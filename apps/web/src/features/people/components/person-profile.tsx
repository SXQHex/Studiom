import { useQuery } from "@tanstack/react-query"
import type {
  PackageTemplate,
  SoldPackage,
} from "@workspace/contracts/commerce"
import type { PersonProfile as Profile } from "@workspace/contracts/profile"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Badge } from "@workspace/ui/components/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { initialsOf } from "@workspace/ui/lib/initials"
import { Link } from "@workspace/ui/components/link"

import { packageTemplatesQuery } from "@/features/packages/api/queries"
import { formatSessionTime } from "@/features/sessions/api/format-session-time"
import { useSessionNames } from "@/features/sessions/api/lookups"
import { formatDay, formatMoney } from "@/lib/intl"

import { usePeopleLabels } from "./labels"
import { AccountBadge } from "./person-table"

/** How many past and upcoming bookings the profile lists. */
const historyLength = 12

function templateOf(
  pkg: SoldPackage,
  templates: readonly PackageTemplate[]
): PackageTemplate | undefined {
  return templates.find(
    (t) => t.id === pkg.templateId && t.version === pkg.templateVersion
  )
}

/**
 * One person inside the organization (T17, T22): their credits, booking and
 * attendance history, debts and documents. `readOnly` drops every action, for
 * the organization's oversight view (T34).
 */
export function PersonProfile({
  profile,
  organizationId,
  centerId,
  timeZone,
  readOnly = false,
  actions,
  sessionHref,
}: {
  profile: Profile
  organizationId: string
  centerId: string
  timeZone: string
  readOnly?: boolean
  /** Actions for the header, for example resending the invitation. */
  actions?: ReactNode
  sessionHref?: (sessionId: string) => string
}) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const templates =
    useQuery(packageTemplatesQuery(organizationId)).data?.items ?? []
  const names = useSessionNames(organizationId, centerId)
  const labels = usePeopleLabels()
  const { person, packages, bookings, finance, documents } = profile
  const name = `${person.firstName} ${person.lastName}`
  const openDebts = finance.debts.filter((d) => d.status === "open")
  const livePackages = packages.filter(
    (p) => p.status === "active" || p.status === "frozen"
  )
  const history = bookings.slice(0, historyLength)

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="size-12" aria-hidden>
            <AvatarFallback className="text-base">
              {initialsOf(name, "tr")}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold">{name}</h1>
            <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span>{person.email}</span>
              {person.phone === null ? null : (
                <span className="tabular-nums">{person.phone}</span>
              )}
              <AccountBadge status={person.accountStatus} />
              {readOnly ? (
                <Badge variant="outline">{t("profile.readOnly")}</Badge>
              ) : null}
            </p>
          </div>
        </div>
        {readOnly || actions === undefined ? null : (
          <div className="flex flex-wrap gap-2">{actions}</div>
        )}
      </header>

      <div className="grid gap-4 md:gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>{t("profile.packages")}</h2>
            </CardTitle>
            <CardDescription>{t("profile.packagesText")}</CardDescription>
          </CardHeader>
          <CardContent>
            {livePackages.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("profile.noPackages")}
              </p>
            ) : (
              <ul className="flex flex-col divide-y text-sm">
                {livePackages.map((pkg) => {
                  const template = templateOf(pkg, templates)
                  const left =
                    pkg.creditsTotal === null
                      ? null
                      : Math.max(0, pkg.creditsTotal - pkg.creditsUsed)
                  return (
                    <li
                      key={pkg.id}
                      className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="font-medium">{template?.name}</span>
                        <span className="text-muted-foreground">
                          {t("profile.validUntil", {
                            date: formatDay(
                              `${pkg.expiresOn}T12:00:00Z`,
                              locale
                            ),
                          })}
                        </span>
                      </span>
                      <span className="flex items-center gap-2">
                        {pkg.status === "frozen" ? (
                          <Badge variant="outline">{t("profile.frozen")}</Badge>
                        ) : null}
                        <span className="tabular-nums">
                          {left === null
                            ? t("roster.unlimited")
                            : t("profile.creditsOf", {
                                left,
                                total: pkg.creditsTotal ?? 0,
                              })}
                        </span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <h2>{t("profile.debts")}</h2>
            </CardTitle>
            <CardDescription>{t("profile.debtsText")}</CardDescription>
          </CardHeader>
          <CardContent>
            {openDebts.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("profile.noDebts")}
              </p>
            ) : (
              <ul className="flex flex-col divide-y text-sm">
                {openDebts.map((debt) => (
                  <li
                    key={debt.id}
                    className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                  >
                    <span className="text-muted-foreground">
                      {t("profile.due", {
                        date: formatDay(`${debt.dueOn}T12:00:00Z`, locale),
                      })}
                    </span>
                    <b className="font-medium tabular-nums">
                      {formatMoney(debt.amount, locale)}
                    </b>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>
              <h2>{t("profile.history")}</h2>
            </CardTitle>
            <CardDescription>{t("profile.historyText")}</CardDescription>
          </CardHeader>
          <CardContent>
            {history.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("profile.noHistory")}
              </p>
            ) : (
              <ul className="flex flex-col divide-y text-sm">
                {history.map(({ booking, session }) => {
                  const title = names.title(session)
                  return (
                    <li
                      key={booking.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                    >
                      <span className="flex min-w-0 flex-col">
                        {sessionHref === undefined || readOnly ? (
                          <span className="font-medium">{title}</span>
                        ) : (
                          <Link
                            href={sessionHref(session.id)}
                            className="font-medium hover:underline"
                          >
                            {title}
                          </Link>
                        )}
                        <span className="text-muted-foreground tabular-nums">
                          {formatSessionTime(
                            session.startsAt,
                            timeZone,
                            locale,
                            {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            }
                          )}
                        </span>
                      </span>
                      <Badge
                        variant={
                          booking.status === "attended"
                            ? "secondary"
                            : booking.status === "no_show"
                              ? "destructive"
                              : "outline"
                        }
                      >
                        {labels.booking[booking.status]}
                      </Badge>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>
              <h2>{t("profile.documents")}</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col divide-y text-sm">
              {documents.map((doc) => (
                <li
                  key={doc.id}
                  className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                >
                  <span className="flex flex-col">
                    <span className="font-medium">{doc.title}</span>
                    <span className="text-muted-foreground">
                      {t("profile.version", { version: doc.version })}
                    </span>
                  </span>
                  {doc.acceptedAt === null ? (
                    <Badge variant="outline">{t("profile.notAccepted")}</Badge>
                  ) : (
                    <span className="text-muted-foreground">
                      {t("profile.acceptedOn", {
                        date: formatDay(doc.acceptedAt, locale),
                      })}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
