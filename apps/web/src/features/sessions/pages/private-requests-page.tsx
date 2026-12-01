import { CalendarDateTime, toZoned } from "@internationalized/date"
import { useMutation, useQuery } from "@tanstack/react-query"
import type { PrivateRequest } from "@workspace/contracts/desk"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { StateView } from "@workspace/ui/components/state-view"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"

import type { CenterScope } from "@/components/layouts/center-route"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { useRefusalText } from "@/lib/refusal"

import { localParts } from "../api/center-day"
import { formatSessionTime } from "../api/format-session-time"
import { useSessionNames, type SessionNames } from "../api/lookups"
import {
  privateRequestsQuery,
  respondToRequestMutation,
} from "../api/private-requests"
import { useSessionLabels } from "../components/labels"

/** A wall-clock date and time at the center as a UTC instant. */
function toUtc(date: string, time: string, timeZone: string): string | null {
  const [y, m, d] = date.split("-").map(Number)
  const [hh, mm] = time.split(":").map(Number)
  if (!y || !m || !d || hh === undefined || mm === undefined) return null
  return toZoned(new CalendarDateTime(y, m, d, hh, mm), timeZone)
    .toDate()
    .toISOString()
}

/**
 * Merkez › Program › Özel seans talepleri (T21): accept one of the asked
 * times, propose another or decline with a reason. Open requests come first.
 */
export function PrivateRequestsPage({ scope }: { scope: CenterScope }) {
  const { t } = useTranslation(["center", "nav"])
  const { center, organizationId } = scope
  const query = useQuery(privateRequestsQuery(center.id))
  const names = useSessionNames(organizationId, center.id)

  return (
    <PageBody>
      <PageHeader
        title={t("nav:center.program.pages.privateRequests")}
        description={t("requests.description")}
      />
      <QueryState query={query}>
        {({ items }) =>
          items.length === 0 ? (
            <StateView
              kind="empty"
              title={t("requests.emptyTitle")}
              description={t("requests.emptyText")}
            />
          ) : (
            <ul
              aria-label={t("nav:center.program.pages.privateRequests")}
              className="grid gap-4 md:grid-cols-2"
            >
              {items.map((request) => (
                <li key={request.id}>
                  <RequestCard
                    request={request}
                    names={names}
                    timeZone={center.timeZone}
                  />
                </li>
              ))}
            </ul>
          )
        }
      </QueryState>
    </PageBody>
  )
}

function RequestCard({
  request,
  names,
  timeZone,
}: {
  request: PrivateRequest
  names: SessionNames
  timeZone: string
}) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const refusal = useRefusalText()
  const labels = useSessionLabels()
  const respond = useMutation(respondToRequestMutation)
  const [slot, setSlot] = useState(request.preferredStarts[0] ?? "")
  const when = (utc: string) =>
    formatSessionTime(utc, timeZone, locale, {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    })
  const discipline = names.discipline(request.disciplineId)
  const open = request.status === "pending" || request.status === "proposed"
  const titleId = `request-${request.id}`

  return (
    <Card aria-labelledby={titleId} className="h-full">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center justify-between gap-2">
          <h2 id={titleId}>{request.personName}</h2>
          <Badge
            variant={
              request.status === "pending"
                ? "default"
                : request.status === "declined"
                  ? "destructive"
                  : "secondary"
            }
          >
            {labels.request[request.status]}
          </Badge>
        </CardTitle>
        <CardDescription>
          {t("requests.with", {
            discipline,
            teacher: names.teacher(request.instructorId),
            minutes: request.durationMinutes,
          })}
        </CardDescription>
      </CardHeader>
      <CardContent className="gap-3 text-sm">
        {request.note === null ? null : (
          <p className="rounded-md bg-muted p-3">{request.note}</p>
        )}
        {request.status === "pending" ? (
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              {t("requests.asked")}
            </span>
            <ToggleGroup
              aria-label={t("requests.asked")}
              variant="outline"
              size="sm"
              selectionMode="single"
              disallowEmptySelection
              selectedKeys={[slot]}
              onSelectionChange={(keys) => {
                const [key] = [...keys]
                if (typeof key === "string") setSlot(key)
              }}
              className="flex-wrap"
            >
              {request.preferredStarts.map((start) => (
                <ToggleGroupItem
                  key={start}
                  id={start}
                  className="tabular-nums"
                >
                  {when(start)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        ) : request.agreedStartsAt === null ? null : (
          <p className="tabular-nums">
            {t(
              request.status === "accepted"
                ? "requests.agreed"
                : "requests.proposedAt",
              { time: when(request.agreedStartsAt) }
            )}
          </p>
        )}
        {request.response === null ? null : (
          <p className="text-muted-foreground">
            {t("requests.response", { text: request.response })}
          </p>
        )}
        {respond.isError ? (
          <FieldError>{refusal(respond.error)}</FieldError>
        ) : null}
      </CardContent>
      {open ? (
        <CardFooter className="flex-wrap gap-2">
          {request.status === "pending" ? (
            <Button
              size="sm"
              isDisabled={respond.isPending || slot === ""}
              onPress={() => {
                respond.mutate({
                  requestId: request.id,
                  action: "accept",
                  startsAt: slot,
                })
              }}
            >
              {t("requests.accept")}
            </Button>
          ) : null}
          <ProposeTime request={request} timeZone={timeZone} />
          <DeclineRequest request={request} />
        </CardFooter>
      ) : null}
    </Card>
  )
}

function ProposeTime({
  request,
  timeZone,
}: {
  request: PrivateRequest
  timeZone: string
}) {
  const { t } = useTranslation(["center", "shell"])
  const refusal = useRefusalText()
  const [open, setOpen] = useState(false)
  const respond = useMutation(respondToRequestMutation)
  const first = localParts(request.preferredStarts[0] ?? "", timeZone)

  return (
    <DialogTrigger isOpen={open} onOpenChange={setOpen}>
      <Button size="sm" variant="outline">
        {t("requests.propose")}
      </Button>
      <Dialog closeLabel={t("shell:close")} className="sm:max-w-md">
        <form
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            const date = data.get("date")
            const time = data.get("time")
            const message = data.get("message")
            if (typeof date !== "string" || typeof time !== "string") return
            const startsAt = toUtc(date, time, timeZone)
            if (startsAt === null) return
            respond.mutate(
              {
                requestId: request.id,
                action: "propose",
                startsAt,
                ...(typeof message === "string" && message.trim() !== ""
                  ? { message: message.trim() }
                  : {}),
              },
              {
                onSuccess: () => {
                  setOpen(false)
                },
              }
            )
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("requests.proposeTitle")}</DialogTitle>
            <DialogDescription>
              {t("requests.proposeText", { name: request.personName })}
            </DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor={`propose-date-${request.id}`}>
                  {t("form.date")}
                </FieldLabel>
                <Input
                  id={`propose-date-${request.id}`}
                  name="date"
                  type="date"
                  required
                  defaultValue={first.date}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={`propose-time-${request.id}`}>
                  {t("form.time")}
                </FieldLabel>
                <Input
                  id={`propose-time-${request.id}`}
                  name="time"
                  type="time"
                  required
                  defaultValue="12:00"
                />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor={`propose-message-${request.id}`}>
                {t("requests.message")}
              </FieldLabel>
              <Textarea
                id={`propose-message-${request.id}`}
                name="message"
                rows={2}
              />
            </Field>
            {respond.isError ? (
              <FieldError>{refusal(respond.error)}</FieldError>
            ) : null}
          </FieldGroup>
          <DialogFooter closeLabel={t("form.cancel")}>
            <Button type="submit" isDisabled={respond.isPending}>
              {t("requests.send")}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </DialogTrigger>
  )
}

function DeclineRequest({ request }: { request: PrivateRequest }) {
  const { t } = useTranslation(["center", "shell"])
  const refusal = useRefusalText()
  const [open, setOpen] = useState(false)
  const respond = useMutation(respondToRequestMutation)

  return (
    <DialogTrigger isOpen={open} onOpenChange={setOpen}>
      <Button size="sm" variant="ghost">
        {t("requests.decline")}
      </Button>
      <Dialog closeLabel={t("shell:close")} className="sm:max-w-md">
        <form
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            const reason = new FormData(event.currentTarget).get("reason")
            if (typeof reason !== "string" || reason.trim() === "") return
            respond.mutate(
              {
                requestId: request.id,
                action: "decline",
                reason: reason.trim(),
              },
              {
                onSuccess: () => {
                  setOpen(false)
                },
              }
            )
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("requests.declineTitle")}</DialogTitle>
            <DialogDescription>
              {t("requests.declineText", { name: request.personName })}
            </DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor={`decline-reason-${request.id}`}>
                {t("detail.cancelReason")}
              </FieldLabel>
              <Textarea
                id={`decline-reason-${request.id}`}
                name="reason"
                required
                rows={2}
              />
            </Field>
            {respond.isError ? (
              <FieldError>{refusal(respond.error)}</FieldError>
            ) : null}
          </FieldGroup>
          <DialogFooter closeLabel={t("form.cancel")}>
            <Button
              type="submit"
              variant="destructive"
              isDisabled={respond.isPending}
            >
              {t("requests.decline")}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </DialogTrigger>
  )
}
