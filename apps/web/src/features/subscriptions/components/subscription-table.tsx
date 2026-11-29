import type { SubscriptionRow } from "@workspace/contracts/platform"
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

import {
  daysUntil,
  formatDay,
  formatDaysFromNow,
  formatMoney,
} from "@/lib/intl"
import { useNow } from "@/lib/use-now"

import { statusVariant, useSubscriptionLabels } from "./labels"

/** Subscriptions as rows; choosing one opens it (`onOpen`). */
export function SubscriptionTable({
  rows,
  label,
  onOpen,
}: {
  rows: readonly SubscriptionRow[]
  label: string
  onOpen: (organizationId: string) => void
}) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const labels = useSubscriptionLabels()
  const now = useNow()

  return (
    <Table
      aria-label={label}
      className="min-w-[40rem]"
      onRowAction={(key) => {
        onOpen(String(key))
      }}
    >
      <TableHeader>
        <TableHead isRowHeader>
          {t("subscriptions.columns.organization")}
        </TableHead>
        <TableHead>{t("subscriptions.columns.plan")}</TableHead>
        <TableHead className="text-end">
          {t("subscriptions.columns.price")}
        </TableHead>
        <TableHead>{t("subscriptions.columns.status")}</TableHead>
        <TableHead>{t("subscriptions.columns.periodEnds")}</TableHead>
      </TableHeader>
      <TableBody
        items={rows}
        renderEmptyState={() => (
          <StateView kind="empty" title={t("subscriptions.empty")} />
        )}
      >
        {({ subscription, organizationName, planName }) => (
          <TableRow id={subscription.organizationId} className="cursor-pointer">
            <TableCell className="font-medium">{organizationName}</TableCell>
            <TableCell>
              <div className="flex flex-col">
                <span>{planName}</span>
                <span className="text-muted-foreground">
                  {labels.cycle[subscription.cycle]}
                </span>
              </div>
            </TableCell>
            <TableCell className="text-end tabular-nums">
              {formatMoney(subscription.price, locale)}
              <span className="text-muted-foreground">
                {labels.per[subscription.cycle]}
              </span>
            </TableCell>
            <TableCell>
              <Badge variant={statusVariant[subscription.status]}>
                {labels.status[subscription.status]}
              </Badge>
            </TableCell>
            <TableCell className="tabular-nums">
              <div className="flex flex-col">
                <span>
                  {formatDaysFromNow(
                    daysUntil(subscription.periodEndsAt, now),
                    locale
                  )}
                </span>
                <span className="text-muted-foreground">
                  {formatDay(subscription.periodEndsAt, locale)}
                </span>
              </div>
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}
