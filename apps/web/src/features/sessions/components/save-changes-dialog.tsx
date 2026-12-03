import type { SessionListItem } from "@workspace/contracts/schedule"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogDescription,
  DialogTitle,
} from "@workspace/ui/components/dialog"

import type { SessionDraft } from "../api/calendar-drafts"
import { minutesBetween, weekdayClock } from "../api/program-format"
import { OptionCards, SwitchRow } from "@/components/desk/program-options"
import { Warning } from "@/components/desk/program-parts"

export type SaveScope = "this" | "following"

export interface DraftEntry {
  session: SessionListItem
  draft: SessionDraft
  title: string
  room: string
}

/**
 * "Değişiklikleri kaydet" (target `#mv-dlg`): the moves to save, the members they touch,
 * whether a series changes from this week on, and whether members hear about it.
 */
export function SaveChangesDialog({
  entries,
  timeZone,
  locale,
  saving,
  error,
  onClose,
  onSave,
}: {
  entries: readonly DraftEntry[]
  timeZone: string
  locale: string
  saving: boolean
  error: string | null
  onClose: () => void
  onSave: (scope: SaveScope, notify: boolean) => void
}) {
  const { t } = useTranslation(["center", "shell"])
  const [scope, setScope] = useState<SaveScope>("this")
  const [notify, setNotify] = useState(true)
  const recurring = entries.some((e) => e.session.seriesId !== null)
  const following = recurring && scope === "following"
  const members = entries.reduce((sum, e) => sum + e.session.booked, 0)
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      closeLabel={t("shell:close")}
      showCloseButton={false}
      className="gap-0 bg-card p-0 sm:max-w-[30rem]"
    >
      <div className="px-5 pt-4">
        <DialogTitle className="text-base font-semibold">
          {t("program.save.title")}
        </DialogTitle>
        <DialogDescription className="mt-0.5">
          {following ? t("program.save.following") : t("program.save.thisWeek")}
        </DialogDescription>
      </div>
      <div className="px-5 pt-3.5 pb-4">
        <ul className="divide-y">
          {entries.map(({ session, draft, title, room }) => {
            const before = minutesBetween(session.startsAt, session.endsAt)
            const after = minutesBetween(draft.startsAt, draft.endsAt)
            return (
              <li
                key={session.id}
                className="flex items-start justify-between gap-3 py-3"
              >
                <div>
                  <b className="font-medium">{title}</b>
                  <p className="text-[0.8125rem] text-muted-foreground">
                    {t("program.save.members", {
                      room,
                      count: session.booked,
                    })}
                  </p>
                </div>
                <span className="text-end tabular-nums">
                  {weekdayClock(session.startsAt, timeZone, locale)}
                  <span className="text-muted-foreground"> → </span>
                  {weekdayClock(draft.startsAt, timeZone, locale)}
                  {before === after ? null : (
                    <>
                      <br />
                      <span className="text-muted-foreground">
                        {t("program.save.duration", {
                          from: before,
                          to: after,
                        })}
                      </span>
                    </>
                  )}
                </span>
              </li>
            )
          })}
        </ul>
        {recurring ? (
          <div className="mt-3 grid gap-2">
            <OptionCards
              legend={t("program.scope")}
              value={scope}
              onChange={setScope}
              options={[
                {
                  id: "this",
                  title: t("program.save.onlyWeek"),
                  hint: t("program.save.onlyWeekHint"),
                },
                {
                  id: "following",
                  title: t("program.save.followingWeeks"),
                  hint: t("program.save.followingWeeksHint"),
                },
              ]}
            />
          </div>
        ) : null}
        {error === null ? null : (
          <div className="mt-3">
            <Warning>{error}</Warning>
          </div>
        )}
        <div className="mt-3">
          <SwitchRow
            title={t("program.notify")}
            description={t("program.save.affected", { count: members })}
            isSelected={notify}
            onChange={setNotify}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-b-xl border-t bg-muted/50 px-5 py-2.5">
        <Button variant="outline" onPress={onClose} isDisabled={saving}>
          {t("program.dismiss")}
        </Button>
        <Button
          isDisabled={saving}
          onPress={() => {
            onSave(recurring ? scope : "this", notify)
          }}
        >
          {t("program.save.ok")}
        </Button>
      </div>
    </Dialog>
  )
}
