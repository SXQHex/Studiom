import type { TenantCenter } from "@workspace/contracts/platform"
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

/** The centers of one organization, archived ones included and marked. */
export function CenterTable({
  centers,
  label,
}: {
  centers: readonly TenantCenter[]
  label: string
}) {
  const { t, i18n } = useTranslation("platform")
  const number = new Intl.NumberFormat(i18n.resolvedLanguage ?? i18n.language)

  return (
    <Table aria-label={label} className="min-w-[36rem]">
      <TableHeader>
        <TableHead isRowHeader>{t("tenant.columns.center")}</TableHead>
        <TableHead>{t("tenant.columns.timeZone")}</TableHead>
        <TableHead className="text-end">{t("tenant.columns.rooms")}</TableHead>
        <TableHead className="text-end">
          {t("tenant.columns.members")}
        </TableHead>
        <TableHead>{t("tenant.columns.status")}</TableHead>
      </TableHeader>
      <TableBody
        items={centers}
        renderEmptyState={() => (
          <StateView kind="empty" title={t("tenant.noCenters")} />
        )}
      >
        {(center) => (
          <TableRow id={center.id}>
            <TableCell>
              <div className="flex flex-col">
                <span className="font-medium">{center.name}</span>
                <span className="text-muted-foreground">{center.city}</span>
              </div>
            </TableCell>
            <TableCell>{center.timeZone}</TableCell>
            <TableCell className="text-end tabular-nums">
              {number.format(center.rooms)}
            </TableCell>
            <TableCell className="text-end tabular-nums">
              {number.format(center.activeMembers)}
            </TableCell>
            <TableCell>
              {center.status === "active" ? (
                <Badge variant="secondary">{t("tenant.centerActive")}</Badge>
              ) : (
                <Badge variant="outline">{t("tenant.centerArchived")}</Badge>
              )}
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}
