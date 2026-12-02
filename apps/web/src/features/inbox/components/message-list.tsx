import type { InboxMessage } from "@workspace/contracts/desk"
import { cn } from "cn"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { ListBox, ListBoxItem } from "@workspace/ui/components/list-box"

/** Received time: the hour today, otherwise the day. */
function receivedLabel(utc: string, now: Date, locale: string) {
  const at = new Date(utc)
  const sameDay = at.toDateString() === now.toDateString()
  return new Intl.DateTimeFormat(
    locale,
    sameDay
      ? { hour: "2-digit", minute: "2-digit" }
      : { day: "numeric", month: "short" }
  ).format(at)
}

/** The messages of one folder; choosing one opens it beside or below. */
export function MessageList({
  messages,
  selectedId,
  onSelect,
  now,
  label,
}: {
  messages: readonly InboxMessage[]
  selectedId: string | null
  onSelect: (id: string) => void
  now: Date
  label: string
}) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  return (
    <ListBox
      aria-label={label}
      items={messages}
      selectionMode="single"
      selectedKeys={selectedId === null ? [] : [selectedId]}
      onSelectionChange={(keys) => {
        if (keys === "all") return
        const [key] = [...keys]
        if (typeof key === "string") onSelect(key)
      }}
      className="flex flex-col divide-y outline-none"
    >
      {(message) => {
        const unread = message.readAt === null
        return (
          <ListBoxItem
            id={message.id}
            textValue={`${message.fromName} ${message.subject}`}
            className={cn(
              "flex cursor-default flex-col gap-1 px-4 py-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 data-hovered:bg-muted/50 data-selected:bg-muted"
            )}
          >
            <span className="flex items-center justify-between gap-2">
              <span className={cn("truncate", unread && "font-semibold")}>
                {message.fromName}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {receivedLabel(message.receivedAt, now, locale)}
              </span>
            </span>
            <span className="flex items-center gap-2">
              {unread ? (
                <span className="sr-only">{t("inbox.unread")}</span>
              ) : null}
              {unread ? (
                <span
                  aria-hidden
                  className="size-2 shrink-0 rounded-full bg-now"
                />
              ) : null}
              <span
                className={cn(
                  "truncate",
                  unread ? "font-medium" : "text-muted-foreground"
                )}
              >
                {message.subject}
              </span>
              {message.channel === "public_form" ? (
                <Badge variant="outline" className="ms-auto">
                  {t("inbox.channel.public_form")}
                </Badge>
              ) : null}
            </span>
          </ListBoxItem>
        )
      }}
    </ListBox>
  )
}
