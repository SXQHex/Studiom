import type { SupportSession } from "@workspace/contracts/platform"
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

import { useNow } from "@/lib/use-now"

import { useSupportLabels } from "./labels"

/** The support log: who went into which tenant, why, how and for how long. */
export function SessionTable({
  sessions,
  label,
}: {
  sessions: readonly SupportSession[]
  label: string
}) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const labels = useSupportLabels()
  const now = useNow()
  const when = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })

  // A session that ran out without an exit ended at its expiry.
  const endOf = (session: SupportSession) =>
    session.endedAt ??
    (Date.parse(session.expiresAt) <= now.getTime() ? session.expiresAt : null)

  return (
    <Table aria-label={label} className="min-w-[48rem]">
      <TableHeader>
        <TableHead isRowHeader>{t("support.columns.organization")}</TableHead>
        <TableHead>{t("support.columns.operator")}</TableHead>
        <TableHead>{t("support.columns.reason")}</TableHead>
        <TableHead>{t("support.columns.access")}</TableHead>
        <TableHead>{t("support.columns.started")}</TableHead>
        <TableHead className="text-end">
          {t("support.columns.duration")}
        </TableHead>
      </TableHeader>
      <TableBody
        items={sessions}
        renderEmptyState={() => (
          <StateView kind="empty" title={t("support.emptySessions")} />
        )}
      >
        {(session) => {
          const end = endOf(session)
          const minutes =
            end === null
              ? null
              : Math.max(
                  1,
                  Math.round(
                    (Date.parse(end) - Date.parse(session.startedAt)) / 60_000
                  )
                )
          return (
            <TableRow id={session.id}>
              <TableCell>
                <span className="font-medium">{session.organizationName}</span>
              </TableCell>
              <TableCell>{session.operatorName}</TableCell>
              <TableCell>
                <div className="flex max-w-80 flex-col whitespace-normal">
                  <span>{session.reason}</span>
                  {session.writeReason === null ? null : (
                    <span className="text-muted-foreground">
                      {t("support.writeBecause", {
                        reason: session.writeReason,
                      })}
                    </span>
                  )}
                </div>
              </TableCell>
              <TableCell>
                <Badge
                  variant={session.access === "write" ? "secondary" : "outline"}
                >
                  {labels.access[session.access]}
                </Badge>
              </TableCell>
              <TableCell className="tabular-nums">
                {when.format(new Date(session.startedAt))}
              </TableCell>
              <TableCell className="text-end tabular-nums">
                {minutes === null
                  ? t("support.running")
                  : t("support.minutes", { count: minutes })}
              </TableCell>
            </TableRow>
          )
        }}
      </TableBody>
    </Table>
  )
}
