import type { CandidateBlock } from "@workspace/contracts/schedule"
import { useTranslation } from "react-i18next"

import { wordEnding } from "@/lib/tr-suffix"

import { formatShort } from "../api/program-format"
import { useDeskText } from "./session-desk-text"

/** Why the desk cannot pick a member, in the target's words ("Üye pasif."). */
export function useCandidateBlock() {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const text = useDeskText()
  return (block: CandidateBlock | null): string => {
    if (block === null) return ""
    if (block.reason === "inactive_member") return t("desk.blocks.inactive")
    if (block.reason === "role_has_room") {
      return t("desk.blocks.roleHasRoom", {
        role: text.role(block.role),
        count: block.places,
      })
    }
    const day = formatShort(`${block.on}T12:00:00Z`, "UTC", locale)
    return t("desk.blocks.expired", {
      day,
      at: locale.startsWith("tr") ? wordEnding(day, "locative") : "",
    })
  }
}
