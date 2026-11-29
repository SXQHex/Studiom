import type { PlatformAuditEntry } from "@workspace/contracts/platform"
import { useTranslation } from "react-i18next"

import { StateView } from "@workspace/ui/components/state-view"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import { useAuditLabels } from "./labels"

/** One line for each thing the platform team did: when, who, what, to whom. */
export function AuditTable({
  entries,
  label,
}: {
  entries: readonly PlatformAuditEntry[]
  label: string
}) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const actions = useAuditLabels()
  const when = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })

  return (
    <Table aria-label={label} className="min-w-[48rem]">
      <TableHeader>
        <TableHead>{t("audit.columns.at")}</TableHead>
        <TableHead isRowHeader>{t("audit.columns.action")}</TableHead>
        <TableHead>{t("audit.columns.organization")}</TableHead>
        <TableHead>{t("audit.columns.actor")}</TableHead>
        <TableHead>{t("audit.columns.detail")}</TableHead>
      </TableHeader>
      <TableBody
        items={entries}
        renderEmptyState={() => (
          <StateView kind="empty" title={t("audit.empty")} />
        )}
      >
        {(entry) => (
          <TableRow id={entry.id}>
            <TableCell className="tabular-nums">
              {when.format(new Date(entry.at))}
            </TableCell>
            <TableCell>
              <span className="font-medium">{actions[entry.action]}</span>
            </TableCell>
            <TableCell>
              {entry.organizationName ?? (
                <span className="text-muted-foreground">
                  {t("audit.wholePlatform")}
                </span>
              )}
            </TableCell>
            <TableCell>{entry.actorName}</TableCell>
            <TableCell>
              <div className="flex max-w-80 flex-col whitespace-normal">
                {entry.days === null ? null : (
                  <span className="tabular-nums">
                    {t("audit.days", { count: entry.days })}
                  </span>
                )}
                {entry.detail === null ? null : <span>{entry.detail}</span>}
              </div>
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}
