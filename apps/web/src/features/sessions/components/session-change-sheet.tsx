import { useMutation } from "@tanstack/react-query"
import type {
  SessionChanges,
  SessionDetail,
} from "@workspace/contracts/schedule"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"

import { useRefusalText } from "@/lib/refusal"

import { formatSessionTime } from "../api/format-session-time"
import { localParts } from "../api/center-day"
import { clockOf, minutesOf } from "../api/program-format"
import { updateSessionsMutation } from "../api/queries"
import { OptionCards, SwitchRow } from "./program-options"
import { Warning } from "./program-parts"
import {
  ProgramSheet,
  ProgramSheetBody,
  ProgramSheetFoot,
  ProgramSheetHead,
} from "./program-sheet"
import { useDeskText } from "./session-desk-text"
import { followingOf, type SessionSheetContext } from "./session-sheet-context"

type Scope = "this" | "following"

/**
 * "Seansı düzenle" on the session page (target `#sheet`): the time, the places and the
 * category places, for this session or the ones after it, checked on a preview first.
 */
export function SessionChangeSheet({
  detail,
  context,
  onClose,
}: {
  detail: SessionDetail
  context: SessionSheetContext
  onClose: () => void
}) {
  const { t } = useTranslation("center")
  const refusal = useRefusalText()
  const text = useDeskText()
  const { session, rooms, center, locale } = context
  const tz = center.timeZone
  const room = rooms.find((r) => r.id === session.roomId)
  const quota = detail.session.options.roleCapacity
  const was = {
    start: localParts(session.startsAt, tz).time,
    end: clockOf(session.endsAt, tz, locale),
  }
  const [step, setStep] = useState<1 | 2>(1)
  const [start, setStart] = useState(was.start)
  const [end, setEnd] = useState(was.end)
  const [total, setTotal] = useState(String(session.capacity))
  const [useRoles, setUseRoles] = useState(quota !== null)
  const [leader, setLeader] = useState(String(quota?.leader ?? 0))
  const [follower, setFollower] = useState(String(quota?.follower ?? 0))
  const [scope, setScope] = useState<Scope>("this")
  const [why, setWhy] = useState("")
  const [error, setError] = useState("")
  const update = useMutation(updateSessionsMutation)

  const day = (utc: string) =>
    `${formatSessionTime(utc, tz, locale, { day: "numeric", month: "long" })}, ${formatSessionTime(utc, tz, locale, { weekday: "long" })}`
  const startMin = minutesOf(start)
  const endMin = minutesOf(end)
  const places = Number(total)
  const roles = { leader: Number(leader), follower: Number(follower) }
  const changes: SessionChanges = {}
  if (start !== was.start) changes.startTime = start
  if (start !== was.start || end !== was.end) {
    changes.durationMinutes = endMin - startMin
  }
  if (places !== session.capacity) changes.capacity = places
  if (quota !== null && !useRoles) changes.roleCapacity = null
  if (
    useRoles &&
    quota !== null &&
    (roles.leader !== quota.leader || roles.follower !== quota.follower)
  ) {
    changes.roleCapacity = roles
  }
  const lines: string[] = []
  if (start !== was.start || end !== was.end) {
    lines.push(
      t("desk.edit.timeLine", {
        from: `${was.start} - ${was.end}`,
        to: `${start} - ${end}`,
      })
    )
  }
  if (places !== session.capacity) {
    lines.push(
      t("desk.edit.capacityLine", { from: session.capacity, to: places })
    )
  }
  if (lines.length === 0) lines.push(t("desk.edit.noChange"))
  const reach = scope === "this" ? [session] : followingOf(context)
  const changed = Object.keys(changes).length > 0

  const check = () => {
    if (
      Number.isNaN(startMin) ||
      Number.isNaN(endMin) ||
      startMin >= 24 * 60 ||
      endMin >= 24 * 60
    ) {
      return t("desk.edit.badTime")
    }
    if (endMin <= startMin) return t("desk.edit.endBeforeStart")
    if (!Number.isInteger(places) || places < 1) return t("desk.edit.badPlaces")
    if (room && places > room.capacity) {
      return t("reasons.over_room_limit")
    }
    return ""
  }

  return (
    <ProgramSheet isOpen onClose={onClose}>
      <ProgramSheetHead
        title={step === 1 ? t("desk.edit.title") : t("desk.edit.previewTitle")}
        description={t("desk.edit.timeZone", { timeZone: tz })}
      />
      {step === 1 ? (
        <ProgramSheetBody>
          <div className="grid grid-cols-2 gap-3">
            <Field className="gap-1">
              <FieldLabel htmlFor="e-bas">{t("desk.edit.start")}</FieldLabel>
              <Input
                id="e-bas"
                inputMode="numeric"
                placeholder={t("desk.edit.timePlaceholder")}
                value={start}
                onChange={(e) => {
                  setStart(e.target.value)
                }}
                className="tabular-nums"
              />
            </Field>
            <Field className="gap-1">
              <FieldLabel htmlFor="e-bit">{t("desk.edit.end")}</FieldLabel>
              <Input
                id="e-bit"
                inputMode="numeric"
                placeholder={t("desk.edit.timePlaceholder")}
                value={end}
                onChange={(e) => {
                  setEnd(e.target.value)
                }}
                className="tabular-nums"
              />
            </Field>
            <Field className="col-span-2 gap-1">
              <FieldLabel htmlFor="e-top" className="justify-between">
                {t("desk.edit.total")}
                <span className="text-xs/normal font-normal text-muted-foreground">
                  {t("desk.edit.roomLimit", { count: room?.capacity ?? 0 })}
                </span>
              </FieldLabel>
              <Input
                id="e-top"
                type="number"
                min={0}
                max={room?.capacity}
                value={total}
                onChange={(e) => {
                  setTotal(e.target.value)
                }}
                className="tabular-nums"
              />
              <span className="text-xs/normal text-muted-foreground">
                {t("desk.edit.keepsBookings")}
              </span>
            </Field>
          </div>
          {quota === null ? null : (
            <>
              <SwitchRow
                title={t("desk.edit.useRoles")}
                description={t("desk.edit.useRolesHint")}
                isSelected={useRoles}
                onChange={setUseRoles}
              />
              {useRoles ? (
                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      ["leader", leader, setLeader],
                      ["follower", follower, setFollower],
                    ] as const
                  ).map(([role, value, setValue]) => (
                    <Field key={role} className="gap-1">
                      <FieldLabel htmlFor={`e-${role}`}>
                        {text.role(role)}
                      </FieldLabel>
                      <Input
                        id={`e-${role}`}
                        type="number"
                        min={0}
                        value={value}
                        onChange={(e) => {
                          setValue(e.target.value)
                          const other = role === "leader" ? follower : leader
                          setTotal(
                            String(
                              (Number(e.target.value) || 0) +
                                (Number(other) || 0)
                            )
                          )
                        }}
                        className="tabular-nums"
                      />
                    </Field>
                  ))}
                </div>
              ) : null}
            </>
          )}
          <OptionCards
            legend={t("desk.edit.scope")}
            value={scope}
            onChange={setScope}
            options={[
              {
                id: "this",
                title: t("desk.edit.one"),
                hint: formatSessionTime(session.startsAt, tz, locale, {
                  day: "numeric",
                  month: "long",
                }),
              },
              {
                id: "following",
                title: t("desk.edit.following"),
                hint: t("desk.edit.followingHint"),
              },
            ]}
          />
          <Field className="gap-1">
            <FieldLabel htmlFor="e-neden" className="justify-between">
              {t("desk.sheets.reason")}
              <span className="text-xs/normal font-normal text-muted-foreground">
                {t("desk.sheets.optional")}
              </span>
            </FieldLabel>
            <Textarea
              id="e-neden"
              rows={2}
              placeholder={t("desk.edit.reasonPlaceholder")}
              value={why}
              onChange={(e) => {
                setWhy(e.target.value)
              }}
            />
          </Field>
          {error === "" ? null : <Warning>{error}</Warning>}
        </ProgramSheetBody>
      ) : (
        <ProgramSheetBody>
          <p className="text-muted-foreground">{t("desk.edit.previewLead")}</p>
          <div>
            <h3 className="text-[0.8125rem] font-medium">
              {t("desk.edit.affected", { count: reach.length })}
            </h3>
            <ul className="mt-2 divide-y overflow-hidden rounded-[0.625rem] border">
              {reach.map((s) => (
                <li key={s.id} className="grid gap-0.5 px-3 py-2.5">
                  <b className="font-medium">{day(s.startsAt)}</b>
                  {lines.map((line) => (
                    <span
                      key={line}
                      className="text-[0.8125rem] text-muted-foreground tabular-nums"
                    >
                      {line}
                    </span>
                  ))}
                </li>
              ))}
            </ul>
          </div>
          {error === "" ? null : <Warning>{error}</Warning>}
        </ProgramSheetBody>
      )}
      <ProgramSheetFoot>
        {step === 1 ? (
          <>
            <Button variant="outline" onPress={onClose}>
              {t("desk.sheets.cancel")}
            </Button>
            <Button
              onPress={() => {
                const problem = check()
                setError(problem)
                if (problem === "") setStep(2)
              }}
            >
              {t("desk.edit.preview")}
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="outline"
              onPress={() => {
                setError("")
                setStep(1)
              }}
            >
              {t("desk.edit.back")}
            </Button>
            <Button
              isDisabled={!changed || update.isPending}
              onPress={() => {
                setError("")
                update.mutate(
                  {
                    sessionId: session.id,
                    scope,
                    changes,
                    ...(why.trim() === "" ? {} : { reason: why.trim() }),
                  },
                  {
                    onSuccess: () => {
                      context.done(t("desk.edit.done"))
                    },
                    onError: (e) => {
                      setError(refusal(e))
                    },
                  }
                )
              }}
            >
              {t("desk.edit.apply")}
            </Button>
          </>
        )}
      </ProgramSheetFoot>
    </ProgramSheet>
  )
}
