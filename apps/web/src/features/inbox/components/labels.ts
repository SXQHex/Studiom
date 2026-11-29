import type { InboxFolder, InboxMessage } from "@workspace/contracts/desk"
import { useTranslation } from "react-i18next"

/** Inbox words written out, so the key extractor sees every one. */
export function useInboxLabels() {
  const { t } = useTranslation("center")
  const folder: Record<InboxFolder, string> = {
    inbox: t("inbox.folder.inbox"),
    archive: t("inbox.folder.archive"),
  }
  const channel: Record<InboxMessage["channel"], string> = {
    email: t("inbox.channel.email"),
    public_form: t("inbox.channel.public_form"),
    app: t("inbox.channel.app"),
  }
  return { folder, channel }
}
