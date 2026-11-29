import type { PlatformMember } from "@workspace/contracts/platform"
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

import { useTeamLabels } from "./labels"

/** The platform team; choosing a person opens them (`onOpen`). */
export function TeamTable({
  members,
  label,
  onOpen,
}: {
  members: readonly PlatformMember[]
  label: string
  onOpen: (bindingId: string) => void
}) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const labels = useTeamLabels()

  return (
    <Table
      aria-label={label}
      className="min-w-[40rem]"
      onRowAction={(key) => {
        onOpen(String(key))
      }}
    >
      <TableHeader>
        <TableHead isRowHeader>{t("team.columns.name")}</TableHead>
        <TableHead>{t("team.columns.email")}</TableHead>
        <TableHead>{t("team.columns.role")}</TableHead>
        <TableHead>{t("team.columns.since")}</TableHead>
      </TableHeader>
      <TableBody
        items={members}
        renderEmptyState={() => (
          <StateView kind="empty" title={t("team.empty")} />
        )}
      >
        {(member) => (
          <TableRow id={member.bindingId}>
            <TableCell>
              <span className="font-medium">{member.name}</span>
            </TableCell>
            <TableCell>{member.email}</TableCell>
            <TableCell>
              <div className="flex flex-wrap gap-1.5">
                <Badge
                  variant={
                    member.role === "platform_owner" ? "secondary" : "outline"
                  }
                >
                  {labels.role[member.role]}
                </Badge>
                {member.status === "invited" ? (
                  <Badge variant="outline">{labels.status.invited}</Badge>
                ) : null}
              </div>
            </TableCell>
            <TableCell className="tabular-nums">
              {formatDay(member.since, locale)}
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}
