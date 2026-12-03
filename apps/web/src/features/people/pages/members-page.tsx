import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import type { CenterMember } from "@workspace/contracts/profile"
import {
  LinkIcon,
  MergeIcon,
  SearchIcon,
  UploadIcon,
  UserPlusIcon,
} from "lucide-react"
import { useEffect, useState, useSyncExternalStore } from "react"
import { useTranslation } from "react-i18next"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Badge } from "@workspace/ui/components/badge"
import { Button, LinkButton } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { FieldSet } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Status } from "@workspace/ui/components/status"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { initialsOf } from "@workspace/ui/lib/initials"

import { wordEnding } from "@/lib/tr-suffix"
import {
  CardFoot,
  CardNote,
  CountPill,
  Toolbar,
} from "@/components/desk/card-parts"
import { Segment } from "@/components/desk/program-parts"
import { ProgramSheet } from "@/components/desk/program-sheet"
import type { CenterScope } from "@/components/layouts/center-route"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { formatSessionTime } from "@/features/sessions/api/format-session-time"
import { weekdayClock } from "@/features/sessions/api/program-format"
import { formatMoney } from "@/lib/intl"

import { centerMembersQuery } from "../api/queries"
import { InviteSheet } from "../components/invite-sheet"

type StatusFilter = "all" | "active" | "passive"

/** The target's list table: small muted headings, rows split by a top line. */
const list = {
  head: "h-auto px-0 pe-3 pb-2 text-xs/normal font-medium text-muted-foreground",
  cell: "border-t px-0 py-3 pe-3 whitespace-normal",
} as const

/** Narrower than this the summary beside the list is hidden; a row opens the profile. */
const dockQuery = "(max-width: 1180px)"

/** Whether the screen is too narrow for the dock beside the list. */
function useNarrow() {
  return useSyncExternalStore(
    (change) => {
      const media = globalThis.matchMedia(dockQuery)
      media.addEventListener("change", change)
      return () => {
        media.removeEventListener("change", change)
      }
    },
    () => globalThis.matchMedia(dockQuery).matches
  )
}

const profileHref = (id: string) => `/management/center/people/members/${id}`

/**
 * Merkez › Kişiler › Üyeler (target `uyeler`): every member with their state, what
 * they hold, their next class and their open debt; the chosen one is summed up beside
 * the list. Members are invited by e-mail from a side sheet.
 */
export function MembersPage({ scope }: { scope: CenterScope }) {
  const { t } = useTranslation(["center", "nav"])
  const { center } = scope
  const query = useQuery(centerMembersQuery({ centerId: center.id }))
  const [inviting, setInviting] = useState(false)
  const [notice, setNotice] = useState("")
  const merges = query.data?.mergeSuggestions ?? 0

  useEffect(() => {
    if (notice === "") return undefined
    const timer = setTimeout(() => {
      setNotice("")
    }, 2600)
    return () => {
      clearTimeout(timer)
    }
  }, [notice])

  return (
    <PageBody>
      <PageHeader
        title={t("nav:center.people.pages.members")}
        description={t("members.description")}
      >
        <LinkButton variant="outline" href="/management/center/people/accounts">
          <LinkIcon data-icon="inline-start" />
          {t("members.accounts")}
        </LinkButton>
        <LinkButton variant="outline" href="/management/center/people/merge">
          <MergeIcon data-icon="inline-start" />
          {t("members.merge")}
          {merges > 0 ? <CountPill>{merges}</CountPill> : null}
        </LinkButton>
        <Button variant="outline">
          <UploadIcon data-icon="inline-start" />
          {t("members.import")}
        </Button>
        <Button
          onPress={() => {
            setInviting(true)
          }}
        >
          <UserPlusIcon data-icon="inline-start" />
          {t("members.invite")}
        </Button>
      </PageHeader>
      <QueryState query={query}>
        {(data) => (
          <MemberDesk
            scope={scope}
            items={data.items}
            activeCount={data.activeCount}
            limit={data.limit}
          />
        )}
      </QueryState>
      <ProgramSheet
        isOpen={inviting}
        onClose={() => {
          setInviting(false)
        }}
      >
        {inviting ? (
          <InviteSheet
            centerId={center.id}
            activeCount={query.data?.activeCount ?? 0}
            limit={query.data?.limit ?? null}
            onClose={() => {
              setInviting(false)
            }}
            onDone={(message) => {
              setInviting(false)
              setNotice(message)
            }}
          />
        ) : null}
      </ProgramSheet>
      {notice === "" ? null : <Notice text={notice} />}
    </PageBody>
  )
}

/** The toast of the target: a short line at the foot of the screen. */
function Notice({ text }: { text: string }) {
  return (
    <Status className="fixed inset-s-1/2 bottom-6 z-40 -translate-x-1/2 rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground shadow-[0_0.5rem_1.5rem_oklch(0_0_0/20%)] rtl:translate-x-1/2">
      {text}
    </Status>
  )
}

function MemberDesk({
  scope,
  items,
  activeCount,
  limit,
}: {
  scope: CenterScope
  items: readonly CenterMember[]
  activeCount: number
  limit: number | null
}) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const tz = scope.center.timeZone
  const navigate = useNavigate()
  const narrow = useNarrow()
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<StatusFilter>("all")
  // Like the target, the desk opens on the second member.
  const [selected, setSelected] = useState(
    () => (items[1] ?? items[0])?.id ?? ""
  )
  const wanted = search.trim().toLocaleLowerCase("tr")
  const rows = items.filter(
    (m) =>
      (filter === "all" || m.active === (filter === "active")) &&
      m.name.toLocaleLowerCase("tr").includes(wanted)
  )
  const chosen = items.find((m) => m.id === selected) ?? items[1] ?? items[0]

  const filters: readonly [StatusFilter, string][] = [
    ["all", t("members.filter.all")],
    ["active", t("members.filter.active")],
    ["passive", t("members.filter.passive")],
  ]
  const next = (m: CenterMember) =>
    m.next === null ? "-" : weekdayClock(m.next, tz, locale)
  const day = (date: string) => {
    const at = `${date}T12:00:00Z`
    return `${formatSessionTime(at, tz, locale, { day: "numeric" })} ${formatSessionTime(at, tz, locale, { month: "short" })}`
  }

  const credit = (m: CenterMember) => {
    const c = m.credit
    if (c.kind === "period") {
      if (c.ended) {
        return (
          <span className="text-muted-foreground">{t("members.ended")}</span>
        )
      }
      // The ending follows the word, not the target's fixed "'e" (Ö8).
      const until = day(c.until)
      return t("members.until", {
        day: until,
        ending: wordEnding(until, "dative"),
      })
    }
    const left = c.kind === "count" ? c.left : 0
    const total = c.kind === "count" ? c.total : 0
    return (
      <span className="flex items-center gap-2 tabular-nums">
        <span
          aria-hidden
          className="block h-1.5 w-14 flex-none overflow-hidden rounded-full bg-muted"
        >
          <i
            className="block h-full rounded-full bg-primary"
            style={{
              width: `${total === 0 ? 0 : Math.round((left / total) * 100)}%`,
            }}
          />
        </span>
        {t("members.left", { left, total })}
        {left <= 2 && m.active && total > 0 ? (
          <Badge variant="outline" className="ms-1">
            {t("members.low")}
          </Badge>
        ) : null}
      </span>
    )
  }

  const stateBadge = (m: CenterMember) =>
    m.active ? (
      <Badge variant="outline">{t("members.state.active")}</Badge>
    ) : (
      <Badge variant="secondary" className="text-muted-foreground">
        {t("members.state.passive")}
      </Badge>
    )

  const debt = (m: CenterMember) =>
    m.debt === null ? (
      <span className="text-muted-foreground">-</span>
    ) : (
      <span className="font-medium text-destructive">
        {formatMoney(m.debt, locale)}
      </span>
    )

  return (
    <div className="grid items-start gap-4 min-[73.8125rem]:grid-cols-[minmax(0,1fr)_22rem]">
      <Card className="gap-0 py-0">
        <Toolbar>
          <div className="relative w-full min-[56.3125rem]:w-56">
            <SearchIcon
              aria-hidden
              className="pointer-events-none absolute start-2.5 top-2.5 size-4 text-muted-foreground"
            />
            <Input
              aria-label={t("members.search")}
              placeholder={t("members.search")}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
              }}
              className="h-8 ps-8"
            />
          </div>
          <FieldSet
            aria-label={t("members.filter.label")}
            className="inline-flex max-w-full flex-row gap-0.5 overflow-x-auto rounded-lg bg-muted p-[3px]"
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
            aria-label={t("members.title")}
            // Without the dock, a row opens the profile instead of being chosen.
            selectionMode={narrow ? "none" : "single"}
            selectionBehavior="replace"
            disallowEmptySelection
            selectedKeys={chosen ? [chosen.id] : []}
            onSelectionChange={(keys) => {
              if (keys === "all") return
              const [key] = [...keys]
              if (typeof key === "string") setSelected(key)
            }}
            onRowAction={(key) => {
              if (narrow && typeof key === "string") {
                void navigate({ href: profileHref(key) })
              }
            }}
            className="min-w-[34rem] border-collapse text-sm/normal"
          >
            <TableHeader className="[&_tr]:border-b-0">
              <TableHead isRowHeader className={list.head}>
                {t("members.columns.member")}
              </TableHead>
              <TableHead className={list.head}>
                {t("members.columns.state")}
              </TableHead>
              <TableHead className={list.head}>
                {t("members.columns.credit")}
              </TableHead>
              <TableHead className={list.head}>
                {t("members.columns.next")}
              </TableHead>
              <TableHead className={list.head}>
                {t("members.columns.debt")}
              </TableHead>
            </TableHeader>
            <TableBody
              items={rows}
              dependencies={[locale, tz]}
              renderEmptyState={() => (
                <div className="grid justify-items-center gap-2 border-t px-5 py-10 text-center">
                  <span className="grid size-11 place-items-center rounded-full bg-muted text-muted-foreground">
                    <SearchIcon aria-hidden className="size-4" />
                  </span>
                  <h3 className="mt-1 text-lg font-semibold">
                    {t("members.emptyTitle")}
                  </h3>
                  <p className="max-w-[30rem] text-muted-foreground">
                    {t("members.emptyText")}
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
                      {t("members.clear")}
                    </Button>
                  </div>
                </div>
              )}
            >
              {(m) => (
                <TableRow
                  id={m.id}
                  className="cursor-pointer border-b-0 transition-colors hover:bg-muted/60 data-selected:bg-accent"
                >
                  <TableCell className={list.cell}>
                    <span className="flex items-center gap-2.5">
                      <Avatar size="sm">
                        <AvatarFallback>{initialsOf(m.name)}</AvatarFallback>
                      </Avatar>
                      <span className="grid min-w-0 leading-[1.3]">
                        <span>{m.name}</span>
                        <small className="truncate text-xs/[1.3] text-muted-foreground">
                          {m.email}
                        </small>
                      </span>
                    </span>
                  </TableCell>
                  <TableCell className={list.cell}>{stateBadge(m)}</TableCell>
                  <TableCell className={list.cell}>{credit(m)}</TableCell>
                  <TableCell
                    className={`${list.cell} tabular-nums ${m.next === null ? "text-muted-foreground" : ""}`}
                  >
                    {next(m)}
                  </TableCell>
                  <TableCell className={`${list.cell} tabular-nums`}>
                    {debt(m)}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <CardFoot>
          <CardNote className="tabular-nums">
            {t("members.count", {
              count: rows.length,
              active: activeCount,
              limit: limit ?? "∞",
            })}
          </CardNote>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" isDisabled>
              {t("members.previous")}
            </Button>
            <Button size="sm" variant="outline" isDisabled>
              {t("members.next")}
            </Button>
          </div>
        </CardFoot>
      </Card>
      {chosen ? (
        <Card
          as="aside"
          aria-label={t("members.summary")}
          className="sticky top-18 gap-0 py-0 max-[73.75rem]:hidden"
        >
          <div className="grid gap-4 px-5 pt-3.5 pb-4">
            <div className="flex items-center gap-3">
              <Avatar className="size-16">
                <AvatarFallback className="text-xl text-foreground">
                  {initialsOf(chosen.name)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-base font-semibold">{chosen.name}</h2>
                <div className="mt-1">{stateBadge(chosen)}</div>
              </div>
            </div>
            <dl className="grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-2">
              <dt className="text-muted-foreground">
                {t("members.dock.credit")}
              </dt>
              <dd className="min-w-0 [overflow-wrap:anywhere]">
                {chosen.packageName ?? t("members.dock.noPackage")}
                {chosen.credit.kind === "count"
                  ? t("members.dock.left", { count: chosen.credit.left })
                  : ""}
              </dd>
              <dt className="text-muted-foreground">
                {t("members.dock.next")}
              </dt>
              <dd className="tabular-nums">{next(chosen)}</dd>
              <dt className="text-muted-foreground">
                {t("members.dock.debt")}
              </dt>
              <dd className="tabular-nums">
                {chosen.debt === null ? "-" : debt(chosen)}
              </dd>
              <dt className="text-muted-foreground">
                {t("members.dock.email")}
              </dt>
              <dd className="min-w-0 [overflow-wrap:anywhere]">
                {chosen.email}
              </dd>
            </dl>
          </div>
          <CardFoot>
            <Button
              size="sm"
              variant="outline"
              onPress={() => {
                void navigate({ href: profileHref(chosen.id) })
              }}
            >
              {t("members.dock.allocate")}
            </Button>
            <LinkButton size="sm" href={profileHref(chosen.id)}>
              {t("members.dock.open")}
            </LinkButton>
          </CardFoot>
        </Card>
      ) : null}
    </div>
  )
}
