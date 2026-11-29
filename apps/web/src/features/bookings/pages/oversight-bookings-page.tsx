import type { CalendarDate } from "@internationalized/date"
import { useQuery } from "@tanstack/react-query"
import type { Center } from "@workspace/contracts/organization"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { StateView } from "@workspace/ui/components/state-view"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"

import { CenterFilter } from "@/components/layouts/center-filter"
import { useCenterFilter } from "@/components/layouts/use-center-filter"
import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { useCurrentOrganization } from "@/features/organizations/api/current"
import { centerToday, centerWindow } from "@/features/sessions/api/center-day"
import { formatSessionTime } from "@/features/sessions/api/format-session-time"
import { useSessionNames } from "@/features/sessions/api/lookups"
import { sessionQuery, sessionsQuery } from "@/features/sessions/api/queries"
import { useNow } from "@/lib/use-now"

import { RosterTable } from "../components/roster-table"

/**
 * Organizasyon › Gözetim › Rezervasyonlar (T34): one center's day, read-only.
 * Choosing a session lists who holds a place and where attendance stands.
 */
export function OversightBookingsPage() {
  return (
    <ManagementDrawnPage
      address={{
        group: "organization",
        module: "oversight",
        page: "bookings",
      }}
    >
      <OversightBookings />
    </ManagementDrawnPage>
  )
}

function OversightBookings() {
  const { t } = useTranslation(["oversight", "nav"])
  const { organizationId } = useCurrentOrganization()
  const centers = useCenterFilter(organizationId, { allowAll: false })
  return (
    <PageBody>
      <PageHeader
        title={t("nav:organization.oversight.pages.bookings")}
        description={t("bookings.description")}
      />
      <CenterFilter state={centers} allowAll={false} />
      {centers.center ? (
        <Day
          key={centers.center.id}
          organizationId={organizationId}
          center={centers.center}
        />
      ) : null}
    </PageBody>
  )
}

function Day({
  organizationId,
  center,
}: {
  organizationId: string
  center: Center
}) {
  const { t, i18n } = useTranslation("oversight")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const now = useNow()
  const [day, setDay] = useState<CalendarDate>(() =>
    centerToday(now, center.timeZone)
  )
  const [chosen, setChosen] = useState<string | null>(null)
  const sessions = useQuery(
    sessionsQuery({
      centerId: center.id,
      ...centerWindow(day, center.timeZone, 1),
    })
  )
  const names = useSessionNames(organizationId, center.id)
  const items = sessions.data?.items ?? []
  const selected = items.find((s) => s.id === chosen) ?? items[0]
  const detail = useQuery({
    ...sessionQuery(selected?.id ?? ""),
    enabled: selected !== undefined,
  })
  const time = (utc: string) => formatSessionTime(utc, center.timeZone, locale)
  const dayLabel = formatSessionTime(
    day.toDate(center.timeZone).toISOString(),
    center.timeZone,
    locale,
    { weekday: "long", day: "numeric", month: "long" }
  )
  const move = (days: number) => {
    setDay(day.add({ days }))
    setChosen(null)
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          onPress={() => {
            setDay(centerToday(new Date(), center.timeZone))
            setChosen(null)
          }}
        >
          {t("calendar.today")}
        </Button>
        <Button
          size="icon-sm"
          variant="outline"
          aria-label={t("bookings.previousDay")}
          onPress={() => {
            move(-1)
          }}
        >
          <ChevronLeftIcon className="rtl:rotate-180" />
        </Button>
        <Button
          size="icon-sm"
          variant="outline"
          aria-label={t("bookings.nextDay")}
          onPress={() => {
            move(1)
          }}
        >
          <ChevronRightIcon className="rtl:rotate-180" />
        </Button>
        <strong className="text-sm" aria-live="polite">
          {dayLabel}
        </strong>
      </div>
      <QueryState query={sessions}>
        {() =>
          items.length === 0 ? (
            <StateView kind="empty" title={t("bookings.empty")} />
          ) : (
            <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
              <ToggleGroup
                aria-label={t("bookings.sessions")}
                orientation="vertical"
                selectionMode="single"
                disallowEmptySelection
                selectedKeys={selected ? [selected.id] : []}
                onSelectionChange={(keys) => {
                  const [key] = [...keys]
                  if (key !== undefined) setChosen(String(key))
                }}
                className="flex w-full flex-col items-stretch gap-1"
              >
                {items.map((s) => (
                  <ToggleGroupItem
                    key={s.id}
                    id={s.id}
                    className="h-auto justify-between gap-2 py-2 text-start"
                  >
                    <span className="flex min-w-0 flex-col items-start">
                      <span className="font-medium tabular-nums">
                        {time(s.startsAt)} · {names.title(s)}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {names.room(s)}
                      </span>
                    </span>
                    {s.status === "cancelled" ? (
                      <Badge variant="outline">{t("calendar.cancelled")}</Badge>
                    ) : (
                      <span className="text-xs tabular-nums">
                        {t("calendar.placesValue", {
                          booked: s.booked,
                          capacity: s.capacity,
                        })}
                      </span>
                    )}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              {selected ? (
                <Card className="pb-0">
                  <CardHeader>
                    <CardTitle>
                      <h2>
                        {time(selected.startsAt)} · {names.title(selected)}
                      </h2>
                    </CardTitle>
                    <CardDescription>
                      {`${names.room(selected)} · ${names.teacher(selected.instructorId)}`}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="px-0">
                    <QueryState query={detail}>
                      {(data) => (
                        <RosterTable
                          entries={data.roster}
                          label={t("bookings.roster")}
                        />
                      )}
                    </QueryState>
                  </CardContent>
                </Card>
              ) : null}
            </div>
          )
        }
      </QueryState>
    </>
  )
}
