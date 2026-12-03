import { useMutation, useQuery } from "@tanstack/react-query"
import type { Center } from "@workspace/contracts/organization"
import type { SessionDetail } from "@workspace/contracts/schedule"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"

import { bookMutation, candidatesQuery } from "@/features/bookings/api/queries"
import { useRefusalText } from "@/lib/refusal"

import { weekdayClock } from "../api/program-format"
import { CandidateList } from "./candidate-list"
import { Effects, Warning, type Effect } from "@/components/desk/program-parts"
import {
  ProgramSheet,
  ProgramSheetBody,
  ProgramSheetFoot,
  ProgramSheetHead,
} from "@/components/desk/program-sheet"
import { shortOf } from "./session-desk-text"
import { useCandidateBlock } from "./use-candidate-block"

/**
 * "Bekleme listesine ekle" (target `#wl-sheet`): the member joins at the end and gets an
 * offer in turn when a place opens. An expired package lets them join without an offer.
 */
export function WaitlistAddSheet({
  detail,
  center,
  title,
  place,
  onClose,
  onDone,
}: {
  detail: SessionDetail
  center: Center
  title: string
  /** The place in the queue the member takes. */
  place: number
  onClose: () => void
  onDone: (notice: string) => void
}) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const refusal = useRefusalText()
  const blockText = useCandidateBlock()
  const { session } = detail
  const list = useQuery(
    candidatesQuery({ sessionId: session.id, purpose: "waitlist" })
  )
  const candidates = list.data?.items ?? []
  const [personId, setPersonId] = useState<string | null>(null)
  const [error, setError] = useState("")
  const join = useMutation(bookMutation)
  const picked = candidates.find((c) => c.personId === personId)
  const rows: Effect[] = [
    {
      label: t("desk.join.place"),
      value: t("desk.join.placeValue", { count: place }),
      note: t("desk.join.placeNote"),
    },
    {
      label: t("desk.add.credit"),
      value: t("desk.join.notHeld"),
      note: t("desk.join.creditNote"),
    },
  ]
  if (picked?.hold) {
    rows.push({
      label: t("desk.join.warning"),
      value: t("desk.join.expired"),
      note: t("desk.join.warningNote"),
    })
  }

  return (
    <ProgramSheet isOpen onClose={onClose}>
      <ProgramSheetHead
        title={t("desk.join.title")}
        description={t("desk.join.description", {
          title,
          when: weekdayClock(session.startsAt, center.timeZone, locale),
        })}
      />
      <ProgramSheetBody>
        <CandidateList
          candidates={candidates}
          value={personId}
          blockOf={(c) => blockText(c.block)}
          onChange={setPersonId}
        />
        {picked ? (
          <Effects title={t("desk.sheets.effect")} rows={rows} />
        ) : null}
        {error === "" ? null : <Warning>{error}</Warning>}
      </ProgramSheetBody>
      <ProgramSheetFoot>
        <Button variant="outline" onPress={onClose}>
          {t("desk.sheets.cancel")}
        </Button>
        <Button
          isDisabled={!picked || join.isPending}
          onPress={() => {
            if (!picked) return
            setError("")
            join.mutate(
              {
                sessionId: session.id,
                personId: picked.personId,
                waitlist: true,
                ...(picked.role === null ? {} : { role: picked.role }),
              },
              {
                onSuccess: () => {
                  onDone(t("desk.join.done", { name: shortOf(picked.name) }))
                },
                onError: (e) => {
                  setError(refusal(e))
                },
              }
            )
          }}
        >
          {t("desk.waitlist.add")}
        </Button>
      </ProgramSheetFoot>
    </ProgramSheet>
  )
}
