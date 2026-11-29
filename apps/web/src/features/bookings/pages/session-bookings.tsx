import { useQuery } from "@tanstack/react-query"
import type { Center } from "@workspace/contracts/organization"
import type { SessionDetail } from "@workspace/contracts/schedule"
import { useTranslation } from "react-i18next"

import { Card } from "@workspace/ui/components/card"
import { StateView } from "@workspace/ui/components/state-view"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"

import { QueryState } from "@/components/layouts/query-state"
import { can } from "@/features/capabilities/api/capabilities"
import { capabilitiesQuery } from "@/features/capabilities/api/queries"
import { useTicker } from "@/lib/use-now"

import { waitlistsQuery } from "../api/waitlists"
import { AddParticipant } from "../components/add-participant"
import { attendees } from "../components/attendance"
import { AttendanceList } from "../components/attendance-list"
import { RosterTable } from "../components/roster-table"
import { WaitlistQueue } from "../components/waitlist-queue"

/** The first station no one holds, R1 … R<capacity>. */
function freeSeatOf(detail: SessionDetail): string | null {
  if (!detail.session.options.seatSelection) return null
  const taken = new Set(detail.counts.takenSeats)
  for (let n = 1; n <= detail.session.capacity; n++) {
    if (!taken.has(`R${n}`)) return `R${n}`
  }
  return null
}

/**
 * The booking parts under a session, put in by the route (T16, T20): on the
 * center desk participants, attendance and the waiting list; for a teacher
 * attendance alone (`mode="teacher"`).
 */
export function SessionBookings({
  detail,
  center,
  mode,
}: {
  detail: SessionDetail
  center: Center
  mode: "center" | "teacher"
}) {
  const { t } = useTranslation("center")
  // Ticks, so attendance opens at the start and asks for a reason after the end.
  const now = new Date(useTicker(30_000))
  const { session, roster, counts } = detail
  const capabilities = useQuery(capabilitiesQuery(center.organizationId)).data
  const waitlistOn = capabilities ? can(capabilities, "waitlist") : false
  const placed = attendees(roster)
  const full = counts.booked >= session.capacity
  const upcoming =
    session.status === "scheduled" &&
    Date.parse(session.startsAt) > now.getTime()

  if (mode === "teacher") {
    return (
      <Card className="px-4 py-4">
        <h2 className="text-base font-semibold">
          {t("detail.tabs.attendance")}
        </h2>
        <AttendanceList session={session} roster={roster} now={now} />
      </Card>
    )
  }

  return (
    <Card className="py-0">
      <Tabs
        defaultSelectedKey={
          Date.parse(session.startsAt) <= now.getTime()
            ? "attendance"
            : "people"
        }
        className="gap-0"
      >
        <div className="overflow-x-auto border-b p-3">
          <TabsList aria-label={t("detail.tabs.label")}>
            <TabsTrigger id="people">
              {t("detail.tabs.people")}
              <span className="text-muted-foreground tabular-nums">
                {placed.length}
              </span>
            </TabsTrigger>
            <TabsTrigger id="attendance">
              {t("detail.tabs.attendance")}
            </TabsTrigger>
            <TabsTrigger id="waitlist">
              {t("detail.tabs.waitlist")}
              {counts.waitlisted > 0 ? (
                <span className="text-muted-foreground tabular-nums">
                  {counts.waitlisted}
                </span>
              ) : null}
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent id="people" className="flex flex-col gap-3 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 text-sm">
            <span className="text-muted-foreground">
              {t("roster.counts", {
                booked: counts.booked,
                capacity: session.capacity,
              })}
            </span>
            {upcoming ? (
              <AddParticipant
                session={session}
                organizationId={center.organizationId}
                canWaitlist={waitlistOn}
                full={full}
                freeSeat={freeSeatOf(detail)}
              />
            ) : null}
          </div>
          <div className="overflow-x-auto">
            <RosterTable entries={placed} label={t("detail.tabs.people")} />
          </div>
        </TabsContent>
        <TabsContent id="attendance" className="px-4 py-4">
          <AttendanceList session={session} roster={roster} now={now} />
        </TabsContent>
        <TabsContent id="waitlist" className="py-4">
          {waitlistOn ? (
            <SessionWaitlist
              sessionId={session.id}
              centerId={center.id}
              timeZone={center.timeZone}
            />
          ) : (
            <StateView
              kind="outOfPlan"
              title={t("waitlist.offTitle")}
              description={t("waitlist.offText")}
            />
          )}
        </TabsContent>
      </Tabs>
    </Card>
  )
}

function SessionWaitlist({
  sessionId,
  centerId,
  timeZone,
}: {
  sessionId: string
  centerId: string
  timeZone: string
}) {
  const { t } = useTranslation("center")
  const query = useQuery(waitlistsQuery(centerId))
  return (
    <QueryState query={query}>
      {({ items }) => (
        <div className="overflow-x-auto">
          <WaitlistQueue
            entries={items.filter((e) => e.session.id === sessionId)}
            timeZone={timeZone}
            label={t("detail.tabs.waitlist")}
          />
        </div>
      )}
    </QueryState>
  )
}
