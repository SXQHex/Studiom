import type { Announcement } from "@workspace/contracts/platform"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { StateView } from "@workspace/ui/components/state-view"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import { formatDay } from "@/lib/intl"

import { useSupportLabels } from "./labels"

/** Drafts first, then what was sent; choosing one opens it (`onOpen`). */
export function AnnouncementTable({
  announcements,
  audienceOf,
  label,
  onOpen,
}: {
  announcements: readonly Announcement[]
  audienceOf: (announcement: Announcement) => string
  label: string
  onOpen: (id: string) => void
}) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const labels = useSupportLabels()

  return (
    <Table
      aria-label={label}
      className="min-w-[40rem]"
      onRowAction={(key) => {
        onOpen(String(key))
      }}
    >
      <TableHeader>
        <TableHead isRowHeader>{t("announcements.columns.title")}</TableHead>
        <TableHead>{t("announcements.columns.audience")}</TableHead>
        <TableHead>{t("announcements.columns.status")}</TableHead>
        <TableHead>{t("announcements.columns.date")}</TableHead>
      </TableHeader>
      <TableBody
        items={announcements}
        renderEmptyState={() => (
          <StateView kind="empty" title={t("announcements.empty")} />
        )}
      >
        {(notice) => (
          <TableRow id={notice.id}>
            <TableCell>
              <span className="font-medium">{notice.title}</span>
            </TableCell>
            <TableCell>{audienceOf(notice)}</TableCell>
            <TableCell>
              <Badge
                variant={notice.status === "draft" ? "outline" : "secondary"}
              >
                {labels.notice[notice.status]}
              </Badge>
            </TableCell>
            <TableCell className="tabular-nums">
              {formatDay(notice.publishedAt ?? notice.updatedAt, locale)}
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}
