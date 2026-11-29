import type { DisciplineRow } from "@workspace/contracts/organization-admin"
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

import { useDefinitionLabels } from "./labels"

/** The organization's disciplines; choosing one opens it (`onOpen`). */
export function DisciplineTable({
  disciplines,
  label,
  onOpen,
}: {
  disciplines: readonly DisciplineRow[]
  label: string
  onOpen: (id: string) => void
}) {
  const { t } = useTranslation("organization")
  const labels = useDefinitionLabels()

  return (
    <Table
      aria-label={label}
      className="min-w-[44rem]"
      onRowAction={(key) => {
        onOpen(String(key))
      }}
    >
      <TableHeader>
        <TableHead isRowHeader>{t("disciplines.columns.name")}</TableHead>
        <TableHead>{t("disciplines.columns.kind")}</TableHead>
        <TableHead>{t("disciplines.columns.defaults")}</TableHead>
        <TableHead className="text-end">
          {t("disciplines.columns.templates")}
        </TableHead>
        <TableHead className="text-end">
          {t("disciplines.columns.sessions")}
        </TableHead>
      </TableHeader>
      <TableBody
        items={disciplines}
        renderEmptyState={() => (
          <StateView
            kind="empty"
            title={t("disciplines.empty")}
            description={t("disciplines.emptyText")}
          />
        )}
      >
        {(d) => (
          <TableRow id={d.id}>
            <TableCell>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{d.name}</span>
                {d.status === "archived" ? (
                  <Badge variant="outline">{t("disciplines.archived")}</Badge>
                ) : null}
              </div>
            </TableCell>
            <TableCell>{labels.kind[d.kind]}</TableCell>
            <TableCell>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="secondary">
                  {labels.enrollment[d.defaults.enrollment]}
                </Badge>
                {d.defaults.roleBalance ? (
                  <Badge variant="outline">
                    {t("disciplines.roleBalance")}
                  </Badge>
                ) : null}
                {d.defaults.seatSelection ? (
                  <Badge variant="outline">
                    {t("disciplines.seatSelection")}
                  </Badge>
                ) : null}
              </div>
            </TableCell>
            <TableCell className="text-end tabular-nums">
              {d.templates}
            </TableCell>
            <TableCell className="text-end tabular-nums">
              {d.upcomingSessions}
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}
