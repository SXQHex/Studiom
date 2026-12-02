import { useMutation, useQuery } from "@tanstack/react-query"
import type { InboxFolder, InboxMessage } from "@workspace/contracts/desk"
import { ArchiveIcon, ArchiveRestoreIcon, ArrowLeftIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { FieldError } from "@workspace/ui/components/field"
import { StateView } from "@workspace/ui/components/state-view"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { Link } from "@workspace/ui/components/link"

import type { CenterScope } from "@/components/layouts/center-route"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { useRefusalText } from "@/lib/refusal"
import { useNow } from "@/lib/use-now"

import { inboxQuery, updateMessageMutation } from "../api/queries"
import { useInboxLabels } from "../components/labels"
import { MessageList } from "../components/message-list"

/**
 * Merkez › Kişiler › Gelen kutusu (T23): mail and public form messages to the
 * center. Opening one reads it; archiving moves it out of the way.
 */
export function InboxPage({ scope }: { scope: CenterScope }) {
  const { t } = useTranslation(["center", "nav"])
  const { center } = scope
  const now = useNow()
  const labels = useInboxLabels()
  const [folder, setFolder] = useState<InboxFolder>("inbox")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const query = useQuery(inboxQuery(center.id, folder))
  const title = t("nav:center.people.pages.inbox")
  const unread = query.data?.items.filter((m) => m.readAt === null).length ?? 0

  return (
    <PageBody>
      <PageHeader title={title} description={t("inbox.description")} />
      <ToggleGroup
        aria-label={t("inbox.folders")}
        variant="outline"
        size="sm"
        spacing={0}
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[folder]}
        onSelectionChange={(keys) => {
          const [key] = [...keys]
          if (key === "inbox" || key === "archive") {
            setFolder(key)
            setSelectedId(null)
          }
        }}
      >
        <ToggleGroupItem id="inbox">
          {labels.folder.inbox}
          {folder === "inbox" && unread > 0 ? (
            <span className="text-muted-foreground tabular-nums">{unread}</span>
          ) : null}
        </ToggleGroupItem>
        <ToggleGroupItem id="archive">{labels.folder.archive}</ToggleGroupItem>
      </ToggleGroup>
      <QueryState query={query}>
        {({ items }) => {
          if (items.length === 0) {
            return folder === "inbox" ? (
              <StateView
                kind="empty"
                title={t("inbox.emptyTitle")}
                description={t("inbox.emptyText")}
              />
            ) : (
              <StateView
                kind="empty"
                title={t("inbox.archiveEmptyTitle")}
                description={t("inbox.archiveEmptyText")}
              />
            )
          }
          const selected = items.find((m) => m.id === selectedId) ?? null
          return (
            <Card className="grid gap-0 overflow-hidden py-0 md:grid-cols-[20rem_minmax(0,1fr)]">
              <div
                className={
                  selected === null
                    ? "md:border-e"
                    : "hidden md:block md:border-e"
                }
              >
                <MessageList
                  messages={items}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  now={now}
                  label={labels.folder[folder]}
                />
              </div>
              {selected === null ? (
                <div className="hidden items-center justify-center p-8 text-sm text-muted-foreground md:flex">
                  {t("inbox.pick")}
                </div>
              ) : (
                <MessageView
                  key={selected.id}
                  message={selected}
                  onBack={() => {
                    setSelectedId(null)
                  }}
                  onArchived={() => {
                    setSelectedId(null)
                  }}
                />
              )}
            </Card>
          )
        }}
      </QueryState>
    </PageBody>
  )
}

function MessageView({
  message,
  onBack,
  onArchived,
}: {
  message: InboxMessage
  onBack: () => void
  onArchived: () => void
}) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const refusal = useRefusalText()
  const labels = useInboxLabels()
  const update = useMutation(updateMessageMutation)
  const read = useMutation(updateMessageMutation)
  const archived = message.archivedAt !== null

  // Opening a message reads it, once.
  const { mutate: markRead } = read
  useEffect(() => {
    if (message.readAt === null) markRead({ messageId: message.id, read: true })
  }, [message.id, message.readAt, markRead])

  return (
    <article
      aria-labelledby="message-subject"
      className="flex min-w-0 flex-col gap-4 p-4 md:p-6"
    >
      <Button
        variant="ghost"
        size="sm"
        className="-ms-2 self-start md:hidden"
        onPress={onBack}
      >
        <ArrowLeftIcon data-icon="inline-start" className="rtl:rotate-180" />
        {t("inbox.back")}
      </Button>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="message-subject" className="text-lg font-semibold">
            {message.subject}
          </h2>
          <p className="text-sm text-muted-foreground">
            {message.personId === null ? (
              message.fromName
            ) : (
              <Link
                href={`/management/center/people/members/${message.personId}`}
                className="font-medium text-foreground hover:underline"
              >
                {message.fromName}
              </Link>
            )}{" "}
            · {message.fromEmail}
          </p>
          <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="tabular-nums">
              {new Intl.DateTimeFormat(locale, {
                dateStyle: "medium",
                timeStyle: "short",
              }).format(new Date(message.receivedAt))}
            </span>
            <Badge variant="outline">{labels.channel[message.channel]}</Badge>
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          isDisabled={update.isPending}
          onPress={() => {
            update.mutate(
              { messageId: message.id, archived: !archived },
              { onSuccess: onArchived }
            )
          }}
        >
          {archived ? (
            <ArchiveRestoreIcon data-icon="inline-start" />
          ) : (
            <ArchiveIcon data-icon="inline-start" />
          )}
          {archived ? t("inbox.restore") : t("inbox.archive")}
        </Button>
      </header>
      {update.isError ? <FieldError>{refusal(update.error)}</FieldError> : null}
      <p className="text-sm leading-relaxed whitespace-pre-line">
        {message.body}
      </p>
      <Link
        href={`mailto:${message.fromEmail}?subject=${encodeURIComponent(t("inbox.replySubject", { subject: message.subject }))}`}
        className="self-start text-sm font-medium underline-offset-4 hover:underline"
      >
        {t("inbox.reply")}
      </Link>
    </article>
  )
}
