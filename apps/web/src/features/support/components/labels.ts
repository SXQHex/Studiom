import type {
  Announcement,
  SupportSession,
  SupportTicket,
} from "@workspace/contracts/platform"
import { useTranslation } from "react-i18next"

/** Ticket statuses and session access, spelled out so i18next-cli sees every key. */
export function useSupportLabels() {
  const { t } = useTranslation("platform")
  const status: Record<SupportTicket["status"], string> = {
    open: t("support.status.open"),
    answered: t("support.status.answered"),
    closed: t("support.status.closed"),
  }
  const access: Record<SupportSession["access"], string> = {
    read: t("support.access.read"),
    write: t("support.access.write"),
  }
  const notice: Record<Announcement["status"], string> = {
    draft: t("announcements.status.draft"),
    published: t("announcements.status.published"),
  }
  return { status, access, notice }
}

export const ticketVariant = {
  open: "destructive",
  answered: "secondary",
  closed: "outline",
} as const satisfies Record<SupportTicket["status"], string>
