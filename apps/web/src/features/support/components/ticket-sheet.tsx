import type { SupportTicket } from "@workspace/contracts/platform"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { LinkButton } from "@workspace/ui/components/button"
import {
  Sheet,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"

import { StartSupport } from "@/components/layouts/start-support"
import { formatDay } from "@/lib/intl"

import { ticketVariant, useSupportLabels } from "./labels"

/** One ticket in the side panel, with the way into the tenant's shell. */
export function TicketSheet({
  ticket,
  onClose,
}: {
  ticket: SupportTicket | undefined
  onClose: () => void
}) {
  const { t, i18n } = useTranslation(["platform", "shell"])
  const locale = i18n.resolvedLanguage ?? i18n.language
  const labels = useSupportLabels()

  return (
    <Sheet
      isOpen={ticket !== undefined}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      closeLabel={t("shell:close")}
      className="sm:max-w-md"
    >
      {ticket === undefined ? null : (
        <>
          <SheetHeader>
            <SheetTitle>{ticket.subject}</SheetTitle>
            <SheetDescription>
              <Badge variant={ticketVariant[ticket.status]}>
                {labels.status[ticket.status]}
              </Badge>
            </SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-4 px-4 text-sm">
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
              <dt className="text-muted-foreground">
                {t("support.columns.organization")}
              </dt>
              <dd>{ticket.organizationName}</dd>
              <dt className="text-muted-foreground">
                {t("support.columns.openedBy")}
              </dt>
              <dd>{ticket.openedByName}</dd>
              <dt className="text-muted-foreground">
                {t("support.columns.opened")}
              </dt>
              <dd className="tabular-nums">
                {formatDay(ticket.openedAt, locale)}
              </dd>
            </dl>
            <p className="rounded-lg border px-3 py-2.5">{ticket.body}</p>
          </div>
          <SheetFooter>
            <StartSupport
              organizationId={ticket.organizationId}
              organizationName={ticket.organizationName}
              ticket={{ id: ticket.id, subject: ticket.subject }}
            />
            <LinkButton
              variant="ghost"
              href={`/platform/tenants/organizations/${ticket.organizationId}`}
            >
              {t("support.openOrganization")}
            </LinkButton>
          </SheetFooter>
        </>
      )}
    </Sheet>
  )
}
