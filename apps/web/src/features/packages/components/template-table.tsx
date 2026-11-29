import type { PackageTemplateRow } from "@workspace/contracts/package-templates"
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

import { formatMoney } from "@/lib/intl"

import { useTemplateLabels } from "./template-labels"

/** The organization's package templates; choosing one opens it (`onOpen`). */
export function TemplateTable({
  templates,
  label,
  disciplineName,
  centerName,
  onOpen,
}: {
  templates: readonly PackageTemplateRow[]
  label: string
  disciplineName: (id: string) => string
  centerName: (id: string) => string
  onOpen: (id: string) => void
}) {
  const { t, i18n } = useTranslation("packages")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const labels = useTemplateLabels()

  return (
    <Table
      aria-label={label}
      className="min-w-[56rem]"
      onRowAction={(key) => {
        onOpen(String(key))
      }}
    >
      <TableHeader>
        <TableHead isRowHeader>{t("columns.name")}</TableHead>
        <TableHead>{t("columns.disciplines")}</TableHead>
        <TableHead>{t("columns.rights")}</TableHead>
        <TableHead>{t("columns.centers")}</TableHead>
        <TableHead className="text-end">{t("columns.price")}</TableHead>
        <TableHead className="text-end">{t("columns.active")}</TableHead>
      </TableHeader>
      <TableBody
        items={templates}
        renderEmptyState={() => (
          <StateView
            kind="empty"
            title={t("empty")}
            description={t("emptyText")}
          />
        )}
      >
        {(row) => (
          <TableRow id={row.id}>
            <TableCell>
              <div className="flex flex-col gap-1">
                <span className="font-medium">{row.name}</span>
                <span className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="secondary">{labels.kind[row.kind]}</Badge>
                  <Badge variant="outline" className="tabular-nums">
                    {t("version", { version: row.version })}
                  </Badge>
                  {row.status === "archived" ? (
                    <Badge variant="outline">{t("archived")}</Badge>
                  ) : null}
                </span>
              </div>
            </TableCell>
            <TableCell className="whitespace-normal">
              {row.disciplineIds.map(disciplineName).join(", ")}
            </TableCell>
            <TableCell>
              <div className="flex flex-col tabular-nums">
                <span>{labels.credits(row)}</span>
                <span className="text-muted-foreground">
                  {t("validity", { count: row.validityDays })}
                </span>
              </div>
            </TableCell>
            <TableCell className="whitespace-normal">
              {row.centerIds.map(centerName).join(", ")}
            </TableCell>
            <TableCell className="text-end tabular-nums">
              {formatMoney(row.suggestedPrice, locale)}
            </TableCell>
            <TableCell className="text-end tabular-nums">
              {row.activeRights}
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}
