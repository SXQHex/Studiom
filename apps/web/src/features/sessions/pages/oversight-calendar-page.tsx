import type { CalendarDate } from "@internationalized/date"
import { useQuery } from "@tanstack/react-query"
import type { Center } from "@workspace/contracts/organization"
import type { SessionListItem } from "@workspace/contracts/schedule"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  Sheet,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { useIsMobile } from "@workspace/ui/hooks/use-mobile"

import { CenterFilter } from "@/components/layouts/center-filter"
import { useCenterFilter } from "@/components/layouts/use-center-filter"
import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { useCurrentOrganization } from "@/features/organizations/api/current"
import { useNow } from "@/lib/use-now"

import {
  centerToday,
  centerWindow,
  regionalLocale,
  weekStart,
} from "../api/center-day"
import { formatSessionTime } from "../api/format-session-time"
import { calendarSessionOf } from "../api/calendar-session"
import { useSessionNames } from "../api/lookups"
import { sessionsQuery } from "../api/queries"
import { SessionCalendar } from "../components/session-calendar"

/**
 * Organizasyon › Gözetim › Takvim (T34): one center's week, read-only. Nothing
 * moves or opens for editing; a session shows its facts in a side panel.
 */
export function OversightCalendarPage() {
  return (
    <ManagementDrawnPage
      address={{
        group: "organization",
        module: "oversight",
        page: "calendar",
      }}
    >
      <OversightCalendar />
    </ManagementDrawnPage>
  )
}

function OversightCalendar() {
  const { t } = useTranslation(["oversight", "nav"])
  const { organizationId } = useCurrentOrganization()
  const centers = useCenterFilter(organizationId, { allowAll: false })
  return (
    <PageBody>
      <PageHeader
        title={t("nav:organization.oversight.pages.calendar")}
        description={t("calendar.description")}
      />
      <CenterFilter state={centers} allowAll={false} />
      {centers.center ? (
        <Week
          key={centers.center.id}
          organizationId={organizationId}
          center={centers.center}
        />
      ) : null}
    </PageBody>
  )
}

function Week({
  organizationId,
  center,
}: {
  organizationId: string
  center: Center
}) {
  const { t, i18n } = useTranslation("oversight")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const now = useNow()
  const mobile = useIsMobile()
  const days = mobile ? 1 : 7
  const [day, setDay] = useState<CalendarDate>(() =>
    centerToday(now, center.timeZone)
  )
  const [openId, setOpenId] = useState<string | null>(null)
  const first = days === 7 ? weekStart(day, regionalLocale(locale)) : day
  const query = useQuery(
    sessionsQuery({
      centerId: center.id,
      ...centerWindow(first, center.timeZone, days),
    })
  )
  const names = useSessionNames(organizationId, center.id)
  const at = (d: CalendarDate, options: Intl.DateTimeFormatOptions) =>
    formatSessionTime(
      d.toDate(center.timeZone).toISOString(),
      center.timeZone,
      locale,
      options
    )
  const range =
    days === 1
      ? at(first, { weekday: "long", day: "numeric", month: "long" })
      : `${at(first, { day: "numeric", month: "short" })} – ${at(
          first.add({ days: 6 }),
          { day: "numeric", month: "short", year: "numeric" }
        )}`
  const open = query.data?.items.find((s) => s.id === openId)

  return (
    <Card className="gap-0 py-0">
      <div className="flex flex-wrap items-center gap-2 border-b p-3">
        <Button
          size="sm"
          variant="outline"
          onPress={() => {
            setDay(centerToday(new Date(), center.timeZone))
          }}
        >
          {t("calendar.today")}
        </Button>
        <Button
          size="icon-sm"
          variant="outline"
          aria-label={t("calendar.previous")}
          onPress={() => {
            setDay(day.add({ days: -days }))
          }}
        >
          <ChevronLeftIcon className="rtl:rotate-180" />
        </Button>
        <Button
          size="icon-sm"
          variant="outline"
          aria-label={t("calendar.next")}
          onPress={() => {
            setDay(day.add({ days }))
          }}
        >
          <ChevronRightIcon className="rtl:rotate-180" />
        </Button>
        <strong className="text-sm tabular-nums" aria-live="polite">
          {range}
        </strong>
      </div>
      <CardContent className="p-0">
        <QueryState query={query}>
          {({ items }) => (
            <SessionCalendar
              view={days === 1 ? "day" : "week"}
              date={first.toString()}
              timeZone={center.timeZone}
              locale={locale}
              now={now}
              sessions={items.map((s) => ({
                ...calendarSessionOf(s, {
                  names,
                  now,
                  timeZone: center.timeZone,
                  locale,
                }),
                editable: false,
              }))}
              editable={false}
              labels={{
                cancelled: t("calendar.cancelled"),
                full: t("calendar.full"),
              }}
              onMove={() => undefined}
              onRefuse={() => undefined}
              onSessionKey={(id, event) => {
                if (event.key !== "Enter") return false
                setOpenId(id)
                return true
              }}
              onOpen={setOpenId}
            />
          )}
        </QueryState>
      </CardContent>
      <SessionFacts
        session={open}
        center={center}
        title={open ? names.title(open) : ""}
        room={open ? names.room(open) : ""}
        teacher={open ? names.teacher(open.instructorId) : ""}
        onClose={() => {
          setOpenId(null)
        }}
      />
    </Card>
  )
}

function SessionFacts({
  session,
  center,
  title,
  room,
  teacher,
  onClose,
}: {
  session: SessionListItem | undefined
  center: Center
  title: string
  room: string
  teacher: string
  onClose: () => void
}) {
  const { t, i18n } = useTranslation(["oversight", "shell"])
  const locale = i18n.resolvedLanguage ?? i18n.language
  return (
    <Sheet
      isOpen={session !== undefined}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
      closeLabel={t("shell:close")}
    >
      {session ? (
        <>
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription>
              {formatSessionTime(session.startsAt, center.timeZone, locale, {
                weekday: "long",
                day: "numeric",
                month: "long",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </SheetDescription>
          </SheetHeader>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 px-4 text-sm">
            <dt className="text-muted-foreground">{t("calendar.room")}</dt>
            <dd>{room}</dd>
            <dt className="text-muted-foreground">{t("calendar.teacher")}</dt>
            <dd>{teacher}</dd>
            <dt className="text-muted-foreground">{t("calendar.places")}</dt>
            <dd className="tabular-nums">
              {t("calendar.placesValue", {
                booked: session.booked,
                capacity: session.capacity,
              })}
            </dd>
            {session.waitlisted > 0 ? (
              <>
                <dt className="text-muted-foreground">
                  {t("calendar.waitlist")}
                </dt>
                <dd className="tabular-nums">{session.waitlisted}</dd>
              </>
            ) : null}
            {session.status === "cancelled" ? (
              <>
                <dt className="text-muted-foreground">
                  {t("calendar.cancelled")}
                </dt>
                <dd>{session.cancelReason}</dd>
              </>
            ) : null}
          </dl>
          <p className="px-4 text-sm text-muted-foreground">
            {t("calendar.readOnly")}
          </p>
        </>
      ) : null}
    </Sheet>
  )
}
