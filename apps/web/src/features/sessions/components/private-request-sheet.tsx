import { useMutation } from "@tanstack/react-query"
import type { PrivateRequestItem } from "@workspace/contracts/desk"
import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  NativeSelect,
  NativeSelectOption,
} from "@workspace/ui/components/native-select"
import { Textarea } from "@workspace/ui/components/textarea"

import { useRefusalText } from "@/lib/refusal"

import type { SessionNames } from "../api/lookups"
import { respondToRequestMutation } from "../api/private-requests"
import { atCenter, minutesOf, timeOf } from "../api/program-format"
import { Effects, Warning } from "./program-parts"
import {
  ProgramSheetBody,
  ProgramSheetFoot,
  ProgramSheetHead,
} from "./program-sheet"
import type { RequestText } from "./private-request-text"
import { RequestBadge } from "./private-request-badge"

type Step = "view" | "reject" | "propose" | "accept"

/** The hours a proposal can start at, 10:00 to 17:00 (target `#tl-at`). */
const startHours = Array.from({ length: 8 }, (_, i) => timeOf((10 + i) * 60))

/** The day `days` after `now` at the center, as "2026-11-07" (ADR-008). */
function dayAt(now: Date, timeZone: string, days: number) {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(
    now.getTime() + days * 86_400_000
  )
}

/** A labelled field with its hint on the right (target `.label .hint`). */
function Labelled({
  id,
  label,
  hint,
}: {
  id: string
  label: string
  hint?: string
}) {
  return (
    <FieldLabel htmlFor={id} className="justify-between">
      {label}
      {hint === undefined ? null : (
        <span className="text-xs/normal font-normal text-muted-foreground">
          {hint}
        </span>
      )}
    </FieldLabel>
  )
}

/**
 * One request's sheet: what was asked and whether it can be accepted, then a step to
 * decline, propose another time or accept (target `#tl-sheet`).
 */
export function PrivateRequestSheet({
  request,
  timeZone,
  names,
  text,
  now,
  onClose,
  onDone,
}: {
  request: PrivateRequestItem
  timeZone: string
  names: SessionNames
  text: RequestText
  now: Date
  onClose: () => void
  onDone: (notice: string) => void
}) {
  const { t } = useTranslation("center")
  const refusal = useRefusalText()
  const respond = useMutation(respondToRequestMutation)
  const [step, setStep] = useState<Step>("view")
  const [why, setWhy] = useState("")
  const today = dayAt(now, timeZone, 0)
  const [date, setDate] = useState(() => dayAt(now, timeZone, 3))
  const [start, setStart] = useState("12:00")
  const [message, setMessage] = useState("")
  const reasonRef = useRef<HTMLTextAreaElement>(null)

  // The reject step opens on its reason, as the target focuses `#tl-why`.
  useEffect(() => {
    if (step === "reject") reasonRef.current?.focus()
  }, [step])

  const teacher = names.teacherShort(request.instructorId)
  const checks = text.checks(request)
  const blocker = checks.find((c) => c.blocks)
  const pending = request.status === "pending"
  const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(date) && date > today
  const length = request.durationMinutes

  const go = (next: Step) => {
    respond.reset()
    setStep(next)
  }

  const send = () => {
    if (step === "reject") {
      respond.mutate(
        { requestId: request.id, action: "decline", reason: why.trim() },
        {
          onSuccess: () => {
            onDone(t("requests.done.declined"))
          },
        }
      )
    } else if (step === "propose") {
      const note = message.trim()
      respond.mutate(
        {
          requestId: request.id,
          action: "propose",
          startsAt: atCenter(date, minutesOf(start), timeZone),
          ...(note === "" ? {} : { message: note }),
        },
        {
          onSuccess: () => {
            onDone(t("requests.done.proposed"))
          },
        }
      )
    } else {
      respond.mutate(
        { requestId: request.id, action: "accept" },
        {
          onSuccess: () => {
            onDone(t("requests.done.accepted"))
          },
        }
      )
    }
  }

  const title = {
    view: t("requests.sheet.viewTitle", { name: request.personName }),
    reject: t("requests.sheet.rejectTitle"),
    propose: t("requests.sheet.proposeTitle"),
    accept: t("requests.sheet.acceptTitle"),
  }[step]

  const [y, m, d] = date.split("-")
  const startMinutes = minutesOf(start)

  return (
    <>
      <ProgramSheetHead
        title={title}
        description={t("requests.sheet.sub", {
          day: text.day(request.startsAt),
          time: text.range(request.startsAt, length),
          teacher,
        })}
      />
      <ProgramSheetBody>
        {step === "view" ? (
          <>
            <div>
              <RequestBadge status={request.status} />
              <p className="mt-2 text-muted-foreground">
                {text.state(request)}
              </p>
              {pending && blocker !== undefined ? (
                <p className="mt-2 text-xs text-destructive">
                  {t("requests.sheet.blocked", {
                    what: blocker.label.toLocaleLowerCase("tr"),
                  })}
                </p>
              ) : null}
            </div>
            <p className="max-w-[60ch] rounded-e-lg border-s-2 bg-muted px-3 py-2.5">
              {request.note ?? t("requests.sheet.noNote")}
            </p>
            <Effects title={t("requests.sheet.checks")} rows={checks} />
          </>
        ) : null}
        {step === "reject" ? (
          <Field className="gap-1">
            <Labelled
              id="tl-why"
              label={t("requests.sheet.why")}
              hint={t("requests.sheet.whyHint")}
            />
            <Textarea
              id="tl-why"
              rows={3}
              ref={reasonRef}
              placeholder={t("requests.sheet.whyPlaceholder")}
              value={why}
              onChange={(e) => {
                setWhy(e.target.value)
              }}
            />
          </Field>
        ) : null}
        {step === "propose" ? (
          <>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              <Field className="gap-1">
                <Labelled id="tl-ad" label={t("requests.sheet.day")} />
                <Input
                  id="tl-ad"
                  type="date"
                  className="tabular-nums"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value)
                  }}
                />
              </Field>
              <Field className="gap-1">
                <Labelled
                  id="tl-at"
                  label={t("requests.sheet.start")}
                  hint={t("requests.sheet.startHint", { minutes: length })}
                />
                <NativeSelect
                  id="tl-at"
                  className="w-full tabular-nums"
                  value={start}
                  onChange={(e) => {
                    setStart(e.target.value)
                  }}
                >
                  {startHours.map((h) => (
                    <NativeSelectOption key={h} value={h}>
                      {h}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
            </div>
            <Field className="gap-1">
              <Labelled
                id="tl-an"
                label={t("requests.sheet.message")}
                hint={t("requests.sheet.messageHint")}
              />
              <Textarea
                id="tl-an"
                rows={2}
                placeholder={t("requests.sheet.messagePlaceholder")}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value)
                }}
              />
            </Field>
            <p className="text-xs text-muted-foreground">
              {dateOk
                ? t("requests.sheet.proposeEffect", {
                    date: `${d ?? ""}.${m ?? ""}.${y ?? ""}`,
                    from: start,
                    to: timeOf(startMinutes + length),
                  })
                : t("requests.sheet.pastDay")}
            </p>
          </>
        ) : null}
        {step === "accept" ? (
          <Effects
            title={t("requests.sheet.onAccept")}
            rows={[
              {
                label: t("requests.sheet.lesson"),
                value: t("requests.sheet.lessonValue"),
                note: t("requests.sheet.lessonNote", {
                  day: text.day(request.startsAt),
                  time: text.range(request.startsAt, length),
                  room: text.roomName(request.check.roomId),
                  teacher,
                }),
              },
              {
                label: t("requests.sheet.credits"),
                value:
                  request.check.credits?.left === null
                    ? t("requests.sheet.creditUnlimited")
                    : t("requests.sheet.creditOne"),
                note: t("requests.sheet.creditNote"),
              },
              {
                label: t("requests.sheet.member"),
                value: t("requests.sheet.memberValue"),
                note: t("requests.sheet.memberNote"),
              },
            ]}
          />
        ) : null}
        {respond.isError ? <Warning>{refusal(respond.error)}</Warning> : null}
      </ProgramSheetBody>
      {/* Each step's buttons are its own: a reused one would fade from the last colours. */}
      <ProgramSheetFoot>
        {step === "view" ? (
          pending ? (
            <>
              <Button
                key="reject"
                variant="ghost"
                className="me-auto text-destructive hover:text-destructive"
                onPress={() => {
                  go("reject")
                }}
              >
                {t("requests.sheet.reject")}
              </Button>
              <Button
                key="propose"
                variant="outline"
                onPress={() => {
                  go("propose")
                }}
              >
                {t("requests.sheet.propose")}
              </Button>
              <Button
                key="accept"
                isDisabled={blocker !== undefined}
                {...(blocker?.note === undefined
                  ? {}
                  : { title: blocker.note })}
                onPress={() => {
                  go("accept")
                }}
              >
                {t("requests.sheet.accept")}
              </Button>
            </>
          ) : (
            <Button key="close" variant="outline" onPress={onClose}>
              {t("requests.sheet.close")}
            </Button>
          )
        ) : (
          <>
            <Button
              key="back"
              variant="outline"
              onPress={() => {
                go("view")
              }}
            >
              {t("requests.sheet.back")}
            </Button>
            <Button
              key={`send-${step}`}
              isDisabled={
                respond.isPending ||
                (step === "reject" && why.trim() === "") ||
                (step === "propose" && !dateOk)
              }
              onPress={send}
            >
              {step === "reject"
                ? t("requests.sheet.sendReject")
                : step === "propose"
                  ? t("requests.sheet.sendPropose")
                  : t("requests.sheet.sendAccept")}
            </Button>
          </>
        )}
      </ProgramSheetFoot>
    </>
  )
}
