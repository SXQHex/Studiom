import type { SupportTicket } from "@workspace/contracts/platform"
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

import { ticketVariant, useSupportLabels } from "./labels"

/** Tickets as rows, newest first; choosing one opens it (`onOpen`). */
export function TicketTable({
  tickets,
  label,
  onOpen,
}: {
  tickets: readonly SupportTicket[]
  label: string
  onOpen: (ticketId: string) => void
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
        <TableHead isRowHeader>{t("support.columns.subject")}</TableHead>
        <TableHead>{t("support.columns.organization")}</TableHead>
        <TableHead>{t("support.columns.status")}</TableHead>
        <TableHead>{t("support.columns.opened")}</TableHead>
      </TableHeader>
      <TableBody
        items={tickets}
        renderEmptyState={() => (
          <StateView kind="empty" title={t("support.emptyTickets")} />
        )}
      >
        {(ticket) => (
          <TableRow id={ticket.id}>
            <TableCell>
              <span className="font-medium">{ticket.subject}</span>
            </TableCell>
            <TableCell>{ticket.organizationName}</TableCell>
            <TableCell>
              <Badge variant={ticketVariant[ticket.status]}>
                {labels.status[ticket.status]}
              </Badge>
            </TableCell>
            <TableCell>
              <div className="flex flex-col">
                <span>{ticket.openedByName}</span>
                <span className="text-muted-foreground tabular-nums">
                  {formatDay(ticket.openedAt, locale)}
                </span>
              </div>
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}
