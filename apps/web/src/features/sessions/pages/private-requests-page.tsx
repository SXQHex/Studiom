import { useQuery } from "@tanstack/react-query"
import type {
  PrivateRequestItem,
  PrivateRequestStatus,
} from "@workspace/contracts/desk"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { Status } from "@workspace/ui/components/status"
import { Card } from "@workspace/ui/components/card"
import { FieldSet } from "@workspace/ui/components/field"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import type { CenterScope } from "@/components/layouts/center-route"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { useNow } from "@/lib/use-now"

import { roomsQuery, useSessionNames } from "../api/lookups"
import { privateRequestsQuery } from "../api/private-requests"
import { Segment } from "@/components/desk/program-parts"
import { ProgramSheet } from "@/components/desk/program-sheet"
import { RequestBadge } from "../components/private-request-badge"
import { PrivateRequestSheet } from "../components/private-request-sheet"
import {
  inFilter,
  useRequestText,
  type RequestFilter,
  type RequestText,
} from "../components/private-request-text"
import { Who } from "../components/session-desk-parts"
import { CardFoot, CardNote, Toolbar } from "@/components/desk/card-parts"

/** The target's list table: small muted headings, rows split by a top line, clickable. */
const list = {
  head: "h-auto px-0 pe-3 pb-2 text-xs/normal font-medium text-muted-foreground",
  row: "cursor-pointer border-b-0 transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground",
  cell: "border-t px-0 py-3 pe-3 whitespace-normal",
} as const

/**
 * Merkez › Program › Özel ders talepleri: the times members asked for, filtered by
 * state; a row opens the request to decline, propose another time or accept (target
 * `talepler`).
 */
export function PrivateRequestsPage({ scope }: { scope: CenterScope }) {
  const { t } = useTranslation("center")
  const { center } = scope
  const query = useQuery(privateRequestsQuery(center.id))

  return (
    <PageBody>
      <PageHeader
        title={t("requests.title")}
        description={t("requests.description")}
      />
      <QueryState query={query}>
        {({ items }) => <RequestDesk scope={scope} items={items} />}
      </QueryState>
    </PageBody>
  )
}

function RequestDesk({
  scope,
  items,
}: {
  scope: CenterScope
  items: readonly PrivateRequestItem[]
}) {
  const { t } = useTranslation("center")
  const { center, organizationId } = scope
  const now = useNow()
  const names = useSessionNames(organizationId, center.id)
  const rooms = useQuery(roomsQuery(center.id)).data?.items ?? []
  const text = useRequestText({ timeZone: center.timeZone, names, rooms })
  const [filter, setFilter] = useState<RequestFilter>("pending")
  const [openId, setOpenId] = useState<string | null>(null)
  const [notice, setNotice] = useState("")
  const open = items.find((r) => r.id === openId)
  const rows = items.filter((r) => inFilter(r.status, filter))
  const count = (status: PrivateRequestStatus) =>
    items.filter((r) => r.status === status).length

  useEffect(() => {
    if (notice === "") return undefined
    const timer = setTimeout(() => {
      setNotice("")
    }, 2600)
    return () => {
      clearTimeout(timer)
    }
  }, [notice])

  const kpis = [
    [t("requests.kpi.pending"), count("pending"), t("requests.kpi.pendingSub")],
    [
      t("requests.kpi.proposed"),
      count("proposed"),
      t("requests.kpi.proposedSub"),
    ],
    [
      t("requests.kpi.accepted"),
      count("accepted"),
      t("requests.kpi.acceptedSub"),
    ],
    [
      t("requests.kpi.declined"),
      count("declined"),
      t("requests.kpi.declinedSub"),
    ],
  ] as const

  const filters: readonly [RequestFilter, string][] = [
    ["pending", t("requests.filter.pending")],
    ["proposed", t("requests.filter.proposed")],
    ["done", t("requests.filter.done")],
    ["all", t("requests.filter.all")],
  ]

  return (
    <>
      <div className="grid grid-cols-2 gap-3 min-[56.3125rem]:grid-cols-4">
        {kpis.map(([label, value, sub]) => (
          <Card key={label} className="gap-0.5 px-4 py-3">
            <span className="text-xs/normal text-muted-foreground">
              {label}
            </span>
            <b className="text-[1.375rem]/[1.3] font-semibold tabular-nums">
              {value}
            </b>
            <span className="text-xs/normal text-muted-foreground">{sub}</span>
          </Card>
        ))}
      </div>
      <Card className="gap-0 py-0">
        <Toolbar>
          <FieldSet
            aria-label={t("requests.filter.label")}
            className="inline-flex flex-row gap-0.5 rounded-lg bg-muted p-[3px]"
          >
            {filters.map(([id, label]) => (
              <Segment
                key={id}
                isSelected={filter === id}
                onChange={() => {
                  setFilter(id)
                }}
              >
                {label}
              </Segment>
            ))}
          </FieldSet>
        </Toolbar>
        <RequestTable
          rows={rows}
          text={text}
          names={names}
          onOpen={setOpenId}
        />
        <CardFoot>
          <CardNote className="tabular-nums">
            {t("requests.count", { count: rows.length })}
          </CardNote>
          <CardNote>{t("requests.hint")}</CardNote>
        </CardFoot>
      </Card>
      {notice === "" ? null : (
        <Status className="fixed inset-s-1/2 bottom-6 z-40 -translate-x-1/2 rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground shadow-[0_0.5rem_1.5rem_oklch(0_0_0/20%)] rtl:translate-x-1/2">
          {notice}
        </Status>
      )}
      <ProgramSheet
        isOpen={open !== undefined}
        onClose={() => {
          setOpenId(null)
        }}
      >
        {open === undefined ? null : (
          <PrivateRequestSheet
            key={open.id}
            request={open}
            timeZone={center.timeZone}
            names={names}
            text={text}
            now={now}
            onClose={() => {
              setOpenId(null)
            }}
            onDone={(message) => {
              setOpenId(null)
              setNotice(message)
            }}
          />
        )}
      </ProgramSheet>
    </>
  )
}

function RequestTable({
  rows,
  text,
  names,
  onOpen,
}: {
  rows: readonly PrivateRequestItem[]
  text: RequestText
  names: ReturnType<typeof useSessionNames>
  onOpen: (id: string) => void
}) {
  const { t } = useTranslation("center")
  return (
    <div className="px-5 pb-1 [&>[data-slot=table-container]]:overflow-x-auto">
      <Table
        aria-label={t("requests.title")}
        className="min-w-[34rem] border-collapse text-sm/normal"
        onRowAction={(key) => {
          onOpen(String(key))
        }}
      >
        <TableHeader className="[&_tr]:border-b-0">
          <TableHead isRowHeader className={list.head}>
            {t("requests.columns.member")}
          </TableHead>
          <TableHead className={list.head}>
            {t("requests.columns.time")}
          </TableHead>
          <TableHead className={list.head}>
            {t("requests.columns.teacher")}
          </TableHead>
          <TableHead className={list.head}>
            {t("requests.columns.asked")}
          </TableHead>
          <TableHead className={list.head}>
            {t("requests.columns.status")}
          </TableHead>
        </TableHeader>
        <TableBody
          items={rows}
          renderEmptyState={() => (
            <p className="border-t py-8 text-center text-muted-foreground">
              {t("requests.empty")}
            </p>
          )}
        >
          {(r) => (
            <TableRow id={r.id} className={list.row}>
              <TableCell className={list.cell}>
                <Who name={r.personName}>
                  <span className="grid min-w-0 leading-[1.3]">
                    <span>{r.personName}</span>
                    <small className="truncate text-xs/[1.3] text-muted-foreground">
                      {text.credits(r)}
                    </small>
                  </span>
                </Who>
              </TableCell>
              <TableCell className={`${list.cell} tabular-nums`}>
                {text.day(r.startsAt)}
                <span className="block text-xs/normal text-muted-foreground">
                  {text.range(r.startsAt, r.durationMinutes)}
                </span>
              </TableCell>
              <TableCell className={`${list.cell} text-muted-foreground`}>
                {names.teacherShort(r.instructorId)}
              </TableCell>
              <TableCell
                className={`${list.cell} text-muted-foreground tabular-nums`}
              >
                {text.asked(r)}
              </TableCell>
              <TableCell className={list.cell}>
                <RequestBadge status={r.status} />
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}
