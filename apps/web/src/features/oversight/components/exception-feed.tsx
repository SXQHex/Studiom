import type { ExceptionRow } from "@workspace/contracts/oversight"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { StateView } from "@workspace/ui/components/state-view"

import { formatMoney } from "@/lib/intl"

import { useOversightLabels } from "./labels"

/**
 * İstisnalar (T33): one item per exception — what was done, by whom with which
 * binding, to whom, and the reason the actor had to give (ADR-003).
 */
export function ExceptionFeed({
  rows,
  label,
  showCenter,
}: {
  rows: readonly ExceptionRow[]
  label: string
  /** All centers are listed, so each item names its center. */
  showCenter: boolean
}) {
  const { t, i18n } = useTranslation("oversight")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const labels = useOversightLabels()
  const when = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })

  if (rows.length === 0) {
    return (
      <StateView
        kind="empty"
        title={t("exceptions.empty")}
        description={t("exceptions.emptyText")}
      />
    )
  }
  return (
    <ul aria-label={label} className="flex flex-col divide-y">
      {rows.map((row) => (
        <li key={row.id} className="flex flex-col gap-2 px-4 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{labels.exception[row.kind]}</Badge>
            {row.amount === null ? null : (
              <span className="font-medium tabular-nums">
                {formatMoney(row.amount, locale)}
              </span>
            )}
            {row.deviationPercent === null ? null : (
              <Badge variant="outline" className="tabular-nums">
                {t("exceptions.deviation", { percent: row.deviationPercent })}
              </Badge>
            )}
            {showCenter ? (
              <span className="text-sm text-muted-foreground">
                {row.centerName}
              </span>
            ) : null}
            <time
              dateTime={row.createdAt}
              className="ms-auto text-sm text-muted-foreground tabular-nums"
            >
              {when.format(new Date(row.createdAt))}
            </time>
          </div>
          <p className="text-sm">
            <span className="font-medium">{row.actorName}</span>{" "}
            <span className="text-muted-foreground">
              {t("exceptions.as", {
                role: labels.role[row.actorRole],
                scope: row.actorScopeName,
              })}
            </span>
          </p>
          {row.subjectName === null && row.packageName === null ? null : (
            <p className="text-sm text-muted-foreground">
              {[row.subjectName, row.packageName]
                .filter((x) => x !== null)
                .join(" · ")}
            </p>
          )}
          <blockquote className="border-s-2 ps-3 text-sm">
            <span className="sr-only">{t("exceptions.reason")}: </span>
            {row.reason}
          </blockquote>
        </li>
      ))}
    </ul>
  )
}
