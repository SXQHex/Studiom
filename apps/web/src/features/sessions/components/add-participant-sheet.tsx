import { useMutation, useQuery } from "@tanstack/react-query"
import type { Center } from "@workspace/contracts/organization"
import type {
  SessionCandidate,
  SessionDetail,
} from "@workspace/contracts/schedule"
import { CheckIcon } from "lucide-react"
import { useState } from "react"
import { Checkbox } from "react-aria-components"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Textarea } from "@workspace/ui/components/textarea"

import { bookMutation, candidatesQuery } from "@/features/bookings/api/queries"
import { formatMoney } from "@/lib/intl"
import { useRefusalText } from "@/lib/refusal"

import { weekdayClock } from "../api/program-format"
import { CandidateList } from "./candidate-list"
import { Effects, Warning, type Effect } from "./program-parts"
import {
  ProgramSheet,
  ProgramSheetBody,
  ProgramSheetFoot,
  ProgramSheetHead,
} from "./program-sheet"
import { useCandidateBlock } from "./use-candidate-block"
import {
  freeSeatOf,
  placedOf,
  roleLoad,
  useDeskText,
} from "./session-desk-text"

/**
 * "Katılımcı ekle" (target `#ap-sheet`): the center books a member. Past the capacity or
 * the category's places only with a manager's written reason (ADR-021); an open debt is a
 * warning and the booking goes through (S18).
 */
export function AddParticipantSheet({
  detail,
  center,
  title,
  onClose,
  onDone,
}: {
  detail: SessionDetail
  center: Center
  title: string
  onClose: () => void
  onDone: (notice: string) => void
}) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const refusal = useRefusalText()
  const text = useDeskText()
  const blockText = useCandidateBlock()
  const { session } = detail
  const list = useQuery(
    candidatesQuery({ sessionId: session.id, purpose: "book" })
  )
  const candidates = list.data?.items ?? []
  const [personId, setPersonId] = useState<string | null>(null)
  const [over, setOver] = useState(false)
  const [why, setWhy] = useState("")
  const [error, setError] = useState("")
  const book = useMutation(bookMutation)
  const picked = candidates.find((c) => c.personId === personId)

  const blockOf = (c: SessionCandidate) => blockText(c.block)
  const total = placedOf(detail).length + 1
  const quota = session.options.roleCapacity
  const load = roleLoad(detail)
  const rows: Effect[] = []
  const overs: string[] = []
  if (picked) {
    rows.push(
      {
        label: t("desk.add.credit"),
        value: t("desk.add.oneHeld"),
        note: t("desk.add.spentOnClose"),
      },
      {
        label: t("desk.add.total"),
        value: `${String(total)} / ${String(session.capacity)}`,
      }
    )
    if (total > session.capacity) overs.push("total")
    if (quota !== null && picked.role !== null) {
      const taken = load[picked.role] + 1
      const places = quota[picked.role]
      if (taken > places) overs.push("role")
      rows.push({
        label: text.role(picked.role),
        value: `${String(taken)} / ${String(places)}`,
        note: overs.length > 0 ? t("desk.add.overNote") : "",
      })
    } else if (overs.length > 0) {
      rows.push({ label: "", value: "", note: t("desk.add.overNote") })
    }
  }
  const isOver = overs.length > 0
  const seat = freeSeatOf(detail)
  const ready = picked !== undefined && (!isOver || (over && why.trim() !== ""))

  const save = () => {
    if (!picked) return
    setError("")
    book.mutate(
      {
        sessionId: session.id,
        personId: picked.personId,
        ...(picked.role === null ? {} : { role: picked.role }),
        // The desk gives the first free station; the member picks their own when booking.
        ...(seat === null ? {} : { seat }),
        ...(isOver ? { overCapacity: { reason: why.trim() } } : {}),
      },
      {
        onSuccess: () => {
          onDone(isOver ? t("desk.add.doneOver") : t("desk.add.done"))
        },
        onError: (e) => {
          setError(refusal(e))
        },
      }
    )
  }

  return (
    <ProgramSheet isOpen onClose={onClose}>
      <ProgramSheetHead
        title={t("desk.add.title")}
        description={t("desk.add.description", {
          title,
          when: weekdayClock(session.startsAt, center.timeZone, locale),
        })}
      />
      <ProgramSheetBody>
        <CandidateList
          candidates={candidates}
          value={personId}
          blockOf={blockOf}
          onChange={(id) => {
            setPersonId(id)
            setOver(false)
            setWhy("")
          }}
        />
        {picked && picked.debt !== null ? (
          <p className="text-[0.8125rem] text-destructive">
            {t("desk.add.debt", {
              amount: formatMoney(picked.debt, locale),
            })}
          </p>
        ) : null}
        {picked ? (
          <Effects
            title={t("desk.sheets.effect")}
            rows={rows.filter((r) => r.label !== "")}
          />
        ) : null}
        {isOver ? (
          <div className="grid gap-3">
            <Checkbox
              isSelected={over}
              onChange={setOver}
              className="group/check flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 outline-none data-[selected]:border-foreground"
            >
              <span
                aria-hidden
                className="mt-0.5 grid size-4 shrink-0 place-content-center rounded-[4px] border border-input shadow-xs group-data-[focus-visible]/check:ring-3 group-data-[focus-visible]/check:ring-ring/50 group-data-[selected]/check:border-primary group-data-[selected]/check:bg-primary group-data-[selected]/check:text-primary-foreground"
              >
                {over ? <CheckIcon className="size-3.5" /> : null}
              </span>
              <span className="text-start">
                <b className="block font-medium">{t("desk.add.overTitle")}</b>
                <small className="block text-xs/normal text-muted-foreground">
                  {t("desk.add.overHint")}
                </small>
              </span>
            </Checkbox>
            <Field className="gap-1">
              <FieldLabel htmlFor="ap-why" className="justify-between">
                {t("desk.sheets.reason")}
                <span className="text-xs/normal font-normal text-muted-foreground">
                  {t("desk.sheets.required")}
                </span>
              </FieldLabel>
              <Textarea
                id="ap-why"
                rows={2}
                placeholder={t("desk.add.reasonPlaceholder")}
                value={why}
                onChange={(e) => {
                  setWhy(e.target.value)
                }}
              />
            </Field>
          </div>
        ) : null}
        {error === "" ? null : <Warning>{error}</Warning>}
      </ProgramSheetBody>
      <ProgramSheetFoot>
        <Button variant="outline" onPress={onClose}>
          {t("desk.sheets.cancel")}
        </Button>
        <Button isDisabled={!ready || book.isPending} onPress={save}>
          {t("desk.add.submit")}
        </Button>
      </ProgramSheetFoot>
    </ProgramSheet>
  )
}
