import { useQuery } from "@tanstack/react-query"
import type { EventListItem, StudioEvent } from "@workspace/contracts/schedule"
import { PlusIcon, SearchIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { Status } from "@workspace/ui/components/status"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { FieldSet } from "@workspace/ui/components/field"
import { Card } from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"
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
import { formatMoney } from "@/lib/intl"
import { useNow } from "@/lib/use-now"

import { centerEventsQuery } from "../api/events"
import { roomsQuery } from "../api/lookups"
import { clockOf, dayLabel } from "../api/program-format"
import { EventAddSheet } from "../components/event-add-sheet"
import { Segment } from "../components/program-parts"
import { ProgramSheet } from "../components/program-sheet"
import { CardFoot, CardNote, Toolbar } from "../components/session-desk-parts"

type EventFilter = "all" | StudioEvent["status"]

/** The target's list table: small muted headings, rows split by a top line. */
const list = {
  head: "h-auto px-0 pe-3 pb-2 text-xs/normal font-medium text-muted-foreground",
  cell: "border-t px-0 py-3 pe-3 whitespace-normal",
} as const

/** An event's state as the target badges it (`ST`). */
function EventBadge({ status }: { status: StudioEvent["status"] }) {
  const { t } = useTranslation("center")
  if (status === "draft") {
    return (
      <Badge variant="secondary" className="text-muted-foreground">
        {t("events.status.draft")}
      </Badge>
    )
  }
  if (status === "done") {
    return (
      <Badge variant="outline" className="text-success">
        {t("events.status.done")}
      </Badge>
    )
  }
  if (status === "cancelled") {
    return (
      <Badge variant="outline" className="text-destructive">
        {t("events.status.cancelled")}
      </Badge>
    )
  }
  return <Badge variant="outline">{t("events.status.published")}</Badge>
}

/**
 * Merkez › Program › Etkinlikler: workshops and practice nights with their places
 * and unpaid fees, searched and filtered by state; a new one is added as a draft
 * (target `etkinlikler`).
 */
export function EventsPage({ scope }: { scope: CenterScope }) {
  const { t } = useTranslation("center")
  const query = useQuery(centerEventsQuery(scope.center.id))
  const [adding, setAdding] = useState(false)

  return (
    <PageBody>
      <PageHeader
        title={t("events.title")}
        description={t("events.description")}
      >
        <Button
          onPress={() => {
            setAdding(true)
          }}
        >
          <PlusIcon data-icon="inline-start" />
          {t("events.add")}
        </Button>
      </PageHeader>
      <QueryState query={query}>
        {({ items }) => (
          <EventDesk
            scope={scope}
            items={items}
            adding={adding}
            onAddingChange={setAdding}
          />
        )}
      </QueryState>
    </PageBody>
  )
}

function EventDesk({
  scope,
  items,
  adding,
  onAddingChange,
}: {
  scope: CenterScope
  items: readonly EventListItem[]
  adding: boolean
  onAddingChange: (adding: boolean) => void
}) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const { center, organizationId } = scope
  const tz = center.timeZone
  const now = useNow()
  const rooms = useQuery(roomsQuery(center.id)).data?.items ?? []
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<EventFilter>("all")
  const [notice, setNotice] = useState("")

  useEffect(() => {
    if (notice === "") return undefined
    const timer = setTimeout(() => {
      setNotice("")
    }, 2600)
    return () => {
      clearTimeout(timer)
    }
  }, [notice])

  const wanted = search.trim().toLocaleLowerCase("tr")
  const rows = items
    .filter(
      (e) =>
        (filter === "all" || e.status === filter) &&
        e.title.toLocaleLowerCase("tr").includes(wanted)
    )
    .toSorted((a, b) => a.startsAt.localeCompare(b.startsAt))
  const published = items.filter((e) => e.status === "published")
  const money = (amountMinor: number) =>
    formatMoney({ amountMinor, currency: center.currency }, locale)
  const dueCount = published.reduce((sum, e) => sum + e.due.count, 0)

  const kpis = [
    [
      t("events.kpi.published"),
      String(published.length),
      t("events.kpi.publishedSub"),
    ],
    [
      t("events.kpi.draft"),
      String(items.filter((e) => e.status === "draft").length),
      t("events.kpi.draftSub"),
    ],
    [
      t("events.kpi.registered"),
      String(published.reduce((sum, e) => sum + e.registered, 0)),
      t("events.kpi.registeredSub"),
    ],
    [
      t("events.kpi.due"),
      money(published.reduce((sum, e) => sum + e.due.amount.amountMinor, 0)),
      t("events.kpi.dueSub", { count: dueCount }),
    ],
  ] as const

  const filters: readonly [EventFilter, string][] = [
    ["all", t("events.filter.all")],
    ["published", t("events.filter.published")],
    ["draft", t("events.filter.draft")],
    ["done", t("events.filter.done")],
    ["cancelled", t("events.filter.cancelled")],
  ]

  const place = (e: EventListItem) =>
    e.roomId === null
      ? t("events.outside")
      : (rooms.find((r) => r.id === e.roomId)?.name ?? "")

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
          <div className="relative w-56">
            <SearchIcon
              aria-hidden
              className="pointer-events-none absolute start-2.5 top-2.5 size-4 text-muted-foreground"
            />
            <Input
              aria-label={t("events.search")}
              placeholder={t("events.search")}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
              }}
              className="h-8 ps-8"
            />
          </div>
          <FieldSet
            aria-label={t("events.filter.label")}
            className="ms-auto inline-flex max-w-full flex-row gap-0.5 overflow-x-auto rounded-lg bg-muted p-[3px]"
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
        <div className="px-5 pb-1 [&>[data-slot=table-container]]:overflow-x-auto">
          <Table
            aria-label={t("events.title")}
            className="min-w-[34rem] border-collapse text-sm/normal"
          >
            <TableHeader className="[&_tr]:border-b-0">
              <TableHead isRowHeader className={list.head}>
                {t("events.columns.event")}
              </TableHead>
              <TableHead className={list.head}>
                {t("events.columns.date")}
              </TableHead>
              <TableHead className={list.head}>
                {t("events.columns.place")}
              </TableHead>
              <TableHead className={`${list.head} text-end`}>
                {t("events.columns.registered")}
              </TableHead>
              <TableHead className={list.head}>
                {t("events.columns.fee")}
              </TableHead>
              <TableHead className={list.head}>
                {t("events.columns.status")}
              </TableHead>
            </TableHeader>
            <TableBody
              items={rows}
              dependencies={[rooms, locale, tz]}
              renderEmptyState={() => (
                <div className="grid justify-items-center gap-2 border-t px-5 py-10 text-center">
                  <span className="grid size-11 place-items-center rounded-full bg-muted text-muted-foreground">
                    <SearchIcon aria-hidden className="size-4" />
                  </span>
                  <h3 className="mt-1 text-lg font-semibold">
                    {t("events.emptyTitle")}
                  </h3>
                  <p className="max-w-[30rem] text-muted-foreground">
                    {t("events.emptyText")}
                  </p>
                  <div className="mt-2 flex flex-wrap justify-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onPress={() => {
                        setSearch("")
                        setFilter("all")
                      }}
                    >
                      {t("events.clear")}
                    </Button>
                  </div>
                </div>
              )}
            >
              {(e) => (
                <TableRow
                  id={e.id}
                  className="border-b-0 transition-colors hover:bg-muted/60"
                >
                  <TableCell className={list.cell}>
                    <span className="grid min-w-0 leading-[1.3]">
                      <span>{e.title}</span>
                      <small className="truncate text-xs/[1.3] text-muted-foreground">
                        {e.kind === "practice"
                          ? t("events.kind.practice")
                          : t("events.kind.workshop")}
                      </small>
                    </span>
                  </TableCell>
                  <TableCell className={`${list.cell} tabular-nums`}>
                    {dayLabel(e.startsAt, tz, locale)}
                    <span className="block text-xs/normal text-muted-foreground">
                      {`${clockOf(e.startsAt, tz, locale)} - ${clockOf(e.endsAt, tz, locale)}`}
                    </span>
                  </TableCell>
                  <TableCell className={list.cell}>{place(e)}</TableCell>
                  <TableCell className={`${list.cell} text-end tabular-nums`}>
                    {t("events.places", {
                      registered: e.registered,
                      capacity:
                        e.capacity === null
                          ? t("events.unlimited")
                          : String(e.capacity),
                    })}
                  </TableCell>
                  <TableCell className={`${list.cell} tabular-nums`}>
                    {e.fee === null
                      ? t("events.free")
                      : formatMoney(e.fee, locale)}
                  </TableCell>
                  <TableCell className={list.cell}>
                    <EventBadge status={e.status} />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <CardFoot>
          <CardNote className="tabular-nums">
            {t("events.count", { count: rows.length })}
          </CardNote>
          <CardNote>{t("events.hint")}</CardNote>
        </CardFoot>
      </Card>
      {notice === "" ? null : (
        <Status className="fixed inset-s-1/2 bottom-6 z-40 -translate-x-1/2 rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground shadow-[0_0.5rem_1.5rem_oklch(0_0_0/20%)] rtl:translate-x-1/2">
          {notice}
        </Status>
      )}
      <ProgramSheet
        isOpen={adding}
        onClose={() => {
          onAddingChange(false)
        }}
      >
        {adding ? (
          <EventAddSheet
            center={center}
            organizationId={organizationId}
            events={items}
            now={now}
            onClose={() => {
              onAddingChange(false)
            }}
            onDone={(message) => {
              onAddingChange(false)
              setNotice(message)
            }}
          />
        ) : null}
      </ProgramSheet>
    </>
  )
}
