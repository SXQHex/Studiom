import type { RosterEntry } from "@workspace/contracts/schedule"
import { useTranslation } from "react-i18next"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { initialsOf } from "@workspace/ui/lib/initials"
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

import { useBookingLabels } from "./labels"

/**
 * The people holding a place: their credits, how they booked and where
 * attendance stands. Staff and teachers never see money here (ADR-003).
 */
export function RosterTable({
  entries,
  label,
}: {
  entries: readonly RosterEntry[]
  label: string
}) {
  const { t } = useTranslation("center")
  const labels = useBookingLabels()
  return (
    <Table aria-label={label} className="min-w-[36rem]">
      <TableHeader>
        <TableHead isRowHeader>{t("roster.columns.member")}</TableHead>
        <TableHead>{t("roster.columns.credits")}</TableHead>
        <TableHead>{t("roster.columns.booking")}</TableHead>
        <TableHead>{t("roster.columns.attendance")}</TableHead>
      </TableHeader>
      <TableBody
        items={entries.map((e) => ({ ...e, id: e.booking.id }))}
        renderEmptyState={() => (
          <StateView kind="empty" title={t("roster.empty")} />
        )}
      >
        {(entry) => {
          const { booking } = entry
          return (
            <TableRow id={booking.id}>
              <TableCell>
                <span className="flex items-center gap-2">
                  <Avatar size="sm" aria-hidden>
                    <AvatarFallback>
                      {initialsOf(entry.name, "tr")}
                    </AvatarFallback>
                  </Avatar>
                  <span className="font-medium">{entry.name}</span>
                </span>
              </TableCell>
              <TableCell className="tabular-nums">
                {booking.packageId === null
                  ? t("roster.trial")
                  : entry.creditsLeft === null
                    ? t("roster.unlimited")
                    : t("roster.creditsLeft", { count: entry.creditsLeft })}
              </TableCell>
              <TableCell>
                <span className="flex flex-wrap gap-1">
                  {booking.priority ? (
                    <Badge variant="secondary">{t("roster.course")}</Badge>
                  ) : null}
                  {booking.isMakeup ? (
                    <Badge variant="outline">{t("roster.makeup")}</Badge>
                  ) : null}
                  {booking.role === null ? null : (
                    <Badge variant="outline">{labels.role[booking.role]}</Badge>
                  )}
                  {booking.seat === null ? null : (
                    <Badge variant="outline">
                      {t("roster.seat", { seat: booking.seat })}
                    </Badge>
                  )}
                  {!booking.priority &&
                  !booking.isMakeup &&
                  booking.role === null &&
                  booking.seat === null ? (
                    <span className="text-muted-foreground">
                      {t("roster.single")}
                    </span>
                  ) : null}
                </span>
              </TableCell>
              <TableCell>
                <Badge
                  variant={
                    booking.status === "attended"
                      ? "secondary"
                      : booking.status === "no_show"
                        ? "destructive"
                        : "outline"
                  }
                >
                  {labels.status[booking.status]}
                </Badge>
              </TableCell>
            </TableRow>
          )
        }}
      </TableBody>
    </Table>
  )
}
