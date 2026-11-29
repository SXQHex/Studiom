import type { SetupRequest } from "@workspace/contracts/platform"
import { useTranslation } from "react-i18next"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import { formatDay } from "@/lib/intl"

import { CreateOrganization } from "./create-organization"

/**
 * "Kurulum kuyruğu": people who signed up and asked for an organization
 * (ADR-022). Only the platform owner opens one from here.
 */
export function SetupQueue({
  requests,
  canCreate,
}: {
  requests: readonly SetupRequest[]
  canCreate: boolean
}) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("queue.title")}</h2>
        </CardTitle>
        <CardDescription>
          {canCreate ? t("queue.text") : t("queue.ownerOnly")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {requests.length === 0 ? (
          <p className="text-muted-foreground">{t("queue.empty")}</p>
        ) : (
          <ul
            aria-label={t("queue.title")}
            className="flex flex-col divide-y rounded-lg border"
          >
            {requests.map((request) => (
              <li
                key={request.id}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2.5"
              >
                <div className="flex min-w-0 flex-col">
                  <span className="font-medium">
                    {request.organizationName} · {request.city}
                  </span>
                  <span className="truncate text-muted-foreground">
                    {request.firstName} {request.lastName}, {request.email}
                  </span>
                  <span className="text-muted-foreground">
                    {t("queue.requested", {
                      date: formatDay(request.requestedAt, locale),
                    })}
                  </span>
                </div>
                {canCreate ? <CreateOrganization request={request} /> : null}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
