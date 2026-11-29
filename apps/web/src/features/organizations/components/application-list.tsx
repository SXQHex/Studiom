import type {
  Application,
  CenterRow,
} from "@workspace/contracts/organization-admin"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { FieldError } from "@workspace/ui/components/field"
import {
  Sheet,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { StateView } from "@workspace/ui/components/state-view"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import { useCloseApplication, useRouteApplication } from "../api/admin"
import { OptionSelect } from "./fields"
import { useOrganizationLabels, useRefusal } from "./labels"

type CloseReason = NonNullable<Application["closeReason"]>

function useDateTime() {
  const { i18n } = useTranslation()
  const format = new Intl.DateTimeFormat(
    i18n.resolvedLanguage ?? i18n.language,
    { dateStyle: "medium", timeStyle: "short" }
  )
  return (iso: string) => format.format(new Date(iso))
}

function StatusBadge({ application }: { application: Application }) {
  const { applicationStatus } = useOrganizationLabels()
  const variant =
    application.status === "new"
      ? "default"
      : application.status === "routed"
        ? "secondary"
        : "outline"
  return (
    <Badge variant={variant}>{applicationStatus[application.status]}</Badge>
  )
}

/** Applications from the public page, newest first; choosing one opens it. */
export function ApplicationTable({
  applications,
  centers,
  label,
  onOpen,
}: {
  applications: readonly Application[]
  centers: readonly CenterRow[]
  label: string
  onOpen: (id: string) => void
}) {
  const { t } = useTranslation("organization")
  const { interest } = useOrganizationLabels()
  const when = useDateTime()
  return (
    <Table
      aria-label={label}
      className="min-w-[44rem]"
      onRowAction={(key) => {
        onOpen(String(key))
      }}
    >
      <TableHeader>
        <TableHead isRowHeader>{t("applications.columns.name")}</TableHead>
        <TableHead>{t("applications.columns.interest")}</TableHead>
        <TableHead>{t("applications.columns.received")}</TableHead>
        <TableHead>{t("applications.columns.center")}</TableHead>
        <TableHead>{t("applications.columns.status")}</TableHead>
      </TableHeader>
      <TableBody
        items={applications}
        renderEmptyState={() => (
          <StateView kind="empty" title={t("applications.empty")} />
        )}
      >
        {(a) => (
          <TableRow id={a.id}>
            <TableCell>
              <div className="flex flex-col">
                <span className="font-medium">{a.name}</span>
                <span className="text-muted-foreground">{a.email}</span>
              </div>
            </TableCell>
            <TableCell>
              <div className="flex flex-col">
                <span>{interest[a.interest]}</span>
                {a.sessionLabel ? (
                  <span className="text-muted-foreground">
                    {a.sessionLabel}
                  </span>
                ) : null}
              </div>
            </TableCell>
            <TableCell className="tabular-nums">{when(a.receivedAt)}</TableCell>
            <TableCell>
              {centers.find((c) => c.id === a.centerId)?.name ?? (
                <span className="text-muted-foreground">
                  {t("applications.unrouted")}
                </span>
              )}
            </TableCell>
            <TableCell>
              <div className="flex flex-wrap gap-1">
                <StatusBadge application={a} />
                {a.routing === "auto" ? (
                  <Badge variant="outline">{t("applications.auto")}</Badge>
                ) : null}
              </div>
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}

/**
 * One application: what the visitor wrote and, while it is new, the way to a
 * center or a closing reason (ADR-029).
 */
export function ApplicationSheet({
  application,
  centers,
  onClose,
}: {
  application: Application | undefined
  centers: readonly CenterRow[]
  onClose: () => void
}) {
  const { t } = useTranslation(["organization", "shell"])
  const { interest, closeReason } = useOrganizationLabels()
  const refusal = useRefusal()
  const when = useDateTime()
  const route = useRouteApplication()
  const close = useCloseApplication()
  const active = centers.filter((c) => c.status === "active")
  const [centerId, setCenterId] = useState(active[0]?.id ?? "")
  const [reason, setReason] = useState<CloseReason>("duplicate")
  const reasons: CloseReason[] = [
    "duplicate",
    "spam",
    "not_interested",
    "other",
  ]
  const error = route.error ?? close.error
  const pending = route.isPending || close.isPending

  return (
    <Sheet
      isOpen={application !== undefined}
      onOpenChange={(open) => {
        if (!open) {
          route.reset()
          close.reset()
          onClose()
        }
      }}
      closeLabel={t("shell:close")}
      className="sm:max-w-md"
    >
      {application ? (
        <>
          <SheetHeader>
            <SheetTitle>{application.name}</SheetTitle>
            <SheetDescription>
              {interest[application.interest]} · {when(application.receivedAt)}
            </SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-4 overflow-y-auto px-4 text-sm">
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
              <dt className="text-muted-foreground">
                {t("applications.email")}
              </dt>
              <dd className="break-all">{application.email}</dd>
              <dt className="text-muted-foreground">
                {t("applications.phone")}
              </dt>
              <dd>{application.phone ?? t("applications.none")}</dd>
              <dt className="text-muted-foreground">
                {t("applications.session")}
              </dt>
              <dd>{application.sessionLabel ?? t("applications.none")}</dd>
              <dt className="text-muted-foreground">
                {t("applications.columns.status")}
              </dt>
              <dd>
                <StatusBadge application={application} />
              </dd>
              <dt className="text-muted-foreground">
                {t("applications.consent")}
              </dt>
              <dd>
                {t("applications.consentVersion", {
                  version: application.consentVersion,
                })}
              </dd>
            </dl>
            {application.message ? (
              <blockquote className="border-s-2 ps-3 text-muted-foreground">
                {application.message}
              </blockquote>
            ) : null}
            {application.status === "new" ? (
              <>
                {active.length === 0 ? (
                  <p className="text-muted-foreground">
                    {t("applications.noCenters")}
                  </p>
                ) : (
                  <OptionSelect
                    label={t("applications.routeTo")}
                    value={centerId}
                    options={active.map((c) => ({ id: c.id, label: c.name }))}
                    onChange={setCenterId}
                    hint={t("applications.routeHint")}
                  />
                )}
                <OptionSelect
                  label={t("applications.closeWith")}
                  value={reason}
                  options={reasons.map((r) => ({
                    id: r,
                    label: closeReason[r],
                  }))}
                  onChange={setReason}
                />
              </>
            ) : (
              <p className="text-muted-foreground">
                {application.status === "routed"
                  ? t("applications.routedLine", {
                      center:
                        centers.find((c) => c.id === application.centerId)
                          ?.name ?? "",
                      name:
                        application.routing === "auto"
                          ? t("applications.autoName")
                          : (application.handledByName ?? ""),
                    })
                  : t("applications.closedLine", {
                      reason: application.closeReason
                        ? closeReason[application.closeReason]
                        : "",
                      name: application.handledByName ?? "",
                    })}
                {application.handledAt
                  ? ` · ${when(application.handledAt)}`
                  : ""}
              </p>
            )}
            {error ? <FieldError>{refusal(error)}</FieldError> : null}
          </div>
          {application.status === "new" ? (
            <SheetFooter className="flex-row flex-wrap gap-2">
              <Button
                variant="outline"
                isDisabled={pending}
                onPress={() => {
                  route.reset()
                  close.mutate({ id: application.id, reason })
                }}
              >
                {t("applications.close")}
              </Button>
              <Button
                isPending={route.isPending}
                isDisabled={pending || centerId === ""}
                onPress={() => {
                  close.reset()
                  route.mutate({ id: application.id, centerId })
                }}
              >
                {t("applications.route")}
              </Button>
            </SheetFooter>
          ) : null}
        </>
      ) : null}
    </Sheet>
  )
}
