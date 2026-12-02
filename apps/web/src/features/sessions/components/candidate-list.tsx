import type { SessionCandidate } from "@workspace/contracts/schedule"
import { useTranslation } from "react-i18next"

import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group"
import { Label } from "@workspace/ui/components/label"

import { useDeskText } from "./session-desk-text"

/**
 * The members a sheet can pick (target `#ap-list`, `#wl-list`): a radio card each, with
 * their category and package, and in red why they cannot be picked.
 */
export function CandidateList({
  candidates,
  value,
  blockOf,
  onChange,
}: {
  candidates: readonly SessionCandidate[]
  value: string | null
  /** Why a candidate cannot be picked; "" when they can. */
  blockOf: (candidate: SessionCandidate) => string
  onChange: (personId: string) => void
}) {
  const { t } = useTranslation("center")
  const text = useDeskText()
  return (
    <RadioGroup
      value={value}
      onChange={onChange}
      isDisabled={candidates.length === 0}
      className="gap-2"
    >
      <Label className="mb-0.5 text-sm font-medium">
        {t("desk.sheets.member")}
      </Label>
      {candidates.length === 0 ? (
        <p className="text-[0.8125rem] text-muted-foreground">
          {t("desk.sheets.noCandidates")}
        </p>
      ) : null}
      {candidates.map((c) => {
        const block = blockOf(c)
        return (
          <RadioGroupItem
            key={c.personId}
            value={c.personId}
            isDisabled={block !== ""}
            className="rounded-lg border px-3 py-2.5 data-[selected]:border-foreground"
          >
            <span>
              <b className="block font-medium">{c.name}</b>
              <small className="block text-xs/normal text-muted-foreground">
                {[
                  text.role(c.role),
                  text.credits({ ...c, expired: c.packageExpired }),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
              {block === "" ? null : (
                <small className="block text-xs/normal text-destructive">
                  {block}
                </small>
              )}
            </span>
          </RadioGroupItem>
        )
      })}
    </RadioGroup>
  )
}
