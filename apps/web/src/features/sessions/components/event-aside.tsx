import { useMutation } from "@tanstack/react-query"
import type { EventDetail } from "@workspace/contracts/schedule"
import { useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"

import { useRefusalText } from "@/lib/refusal"
import { numberEnding } from "@/lib/tr-suffix"

import { verifyEventDutyMutation } from "../api/events"
import { activeOf, type EventText } from "./event-desk-text"
import { Warning } from "@/components/desk/program-parts"
import { shortOf } from "./session-desk-text"

function AsideCard({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <Card className="gap-0 py-0">
      <div className="px-5 pt-4">
        <h2 className="text-base/[1.4] font-semibold tracking-[-0.01em]">
          {title}
        </h2>
      </div>
      <div className="px-5 pt-3.5 pb-4">{children}</div>
    </Card>
  )
}

/**
 * Beside an event (target `#ed-aside`): its places, the teachers on duty with their
 * confirmation, and its terms (the packages of a practice, the fee and document of a
 * workshop).
 */
export function EventAside({
  detail,
  text,
  roomCapacity,
  canManage,
  onDone,
}: {
  detail: EventDetail
  text: EventText
  roomCapacity: number | null
  canManage: boolean
  onDone: (notice: string) => void
}) {
  const { t } = useTranslation("center")
  const refusal = useRefusalText()
  const verify = useMutation(verifyEventDutyMutation)
  const [error, setError] = useState("")
  const { event, attendance } = detail
  const taken = activeOf(detail.places).length
  const total = event.capacity
  const published = event.status === "published"
  const ready = attendance.closedAt !== null && published

  return (
    <aside className="grid gap-4">
      <AsideCard title={t("desk.seats.title")}>
        <p className="text-[2rem] leading-[1.1] font-semibold tracking-[-0.02em] tabular-nums">
          {taken}
          <span className="text-[1.1rem] font-normal text-muted-foreground">
            {" "}
            / {text.capacity}
          </span>
        </p>
        <p className="mb-3 text-muted-foreground">
          {total === null
            ? t("eventDesk.seats.unlimited")
            : total - taken > 0
              ? t("desk.seats.free", { count: total - taken })
              : t("desk.seats.full")}
        </p>
        {total === null ? null : (
          <>
            <span className="sr-only">
              {t("eventDesk.seats.label", {
                total,
                taken,
                of: text.locale.startsWith("tr")
                  ? numberEnding(taken, "accusative")
                  : "",
              })}
            </span>
            <div aria-hidden className="grid grid-cols-12 gap-1">
              {Array.from({ length: total }, (_, i) => (
                <i
                  key={i}
                  className={`h-7 rounded-[0.3125rem] ${
                    i < taken
                      ? "bg-primary"
                      : "shadow-[inset_0_0_0_1.5px_var(--primary)]"
                  }`}
                />
              ))}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-x-3.5 gap-y-1 text-xs/normal text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <i className="inline-block size-2.5 rounded-[0.1875rem] bg-primary" />
                {t("eventDesk.seats.taken", { n: taken })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="inline-block size-2.5 rounded-[0.1875rem] shadow-[inset_0_0_0_1.5px_var(--primary)]" />
                {t("desk.seats.empty", { n: Math.max(0, total - taken) })}
              </span>
            </div>
          </>
        )}
        <p className="mt-3 text-xs/normal text-muted-foreground">
          {event.roomId === null
            ? t("eventDesk.seats.outside")
            : t("eventDesk.seats.room", {
                room: text.place,
                limit: roomCapacity ?? 0,
              })}
        </p>
      </AsideCard>
      <AsideCard title={t("eventDesk.duty.title")}>
        <div className="grid gap-3">
          {detail.duty.map(({ instructorId, name }) => {
            const ok = attendance.verifiedInstructorIds.includes(instructorId)
            return (
              <div key={instructorId} className="flex items-center gap-3">
                <Avatar size="sm" aria-hidden>
                  {/* The target's avatar shows the first two letters of the short name. */}
                  <AvatarFallback className="text-foreground">
                    {shortOf(name).slice(0, 2).toLocaleUpperCase("tr")}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <b className="font-medium">{name}</b>
                  <p className="text-[0.8125rem] text-muted-foreground">
                    {ok
                      ? t("eventDesk.duty.verified")
                      : ready
                        ? t("eventDesk.duty.waiting")
                        : t("eventDesk.duty.afterClose")}
                  </p>
                </div>
                {ok ? (
                  <Badge variant="outline" className="text-success">
                    {t("eventDesk.duty.badge")}
                  </Badge>
                ) : published && canManage ? (
                  <Button
                    size="sm"
                    variant="outline"
                    isDisabled={!ready || verify.isPending}
                    onPress={() => {
                      setError("")
                      verify.mutate(
                        { eventId: event.id, instructorId },
                        {
                          onSuccess: () => {
                            onDone(
                              t("eventDesk.duty.done", { name: shortOf(name) })
                            )
                          },
                          onError: (failure) => {
                            setError(refusal(failure))
                          },
                        }
                      )
                    }}
                  >
                    {t("eventDesk.duty.verify")}
                  </Button>
                ) : null}
              </div>
            )
          })}
          {error === "" ? null : <Warning>{error}</Warning>}
          <p className="text-xs/normal text-muted-foreground">
            {t("eventDesk.duty.hint")}
          </p>
        </div>
      </AsideCard>
      <AsideCard title={t("eventDesk.terms.title")}>
        <div className="grid gap-2">
          {event.kind === "practice" ? (
            <>
              <p className="text-[0.8125rem] text-muted-foreground">
                {t("eventDesk.terms.products")}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {detail.productNames.map((name) => (
                  <Badge
                    key={name}
                    variant="secondary"
                    className="text-muted-foreground"
                  >
                    {name}
                  </Badge>
                ))}
              </div>
              <p className="text-xs/normal text-muted-foreground">
                {t("eventDesk.terms.practiceHint")}
              </p>
            </>
          ) : (
            <>
              <p className="text-[0.8125rem] text-muted-foreground">
                {t("eventDesk.terms.fee")}
              </p>
              <b className="font-medium tabular-nums">{text.fee}</b>
              <p className="mt-1 text-[0.8125rem] text-muted-foreground">
                {t("eventDesk.terms.document")}
              </p>
              <b className="font-medium">
                {detail.documentTitle ?? t("events.sheet.noDocument")}
              </b>
            </>
          )}
        </div>
      </AsideCard>
    </aside>
  )
}
