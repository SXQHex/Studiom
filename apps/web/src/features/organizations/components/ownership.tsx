import type { OwnershipState } from "@workspace/contracts/organization-admin"
import { useState } from "react"
import { useTranslation } from "react-i18next"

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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"

import { formatCalendarDate } from "@/lib/calendar-date"
import { formatDay } from "@/lib/intl"

import {
  useCancelTransfer,
  useCloseOrganization,
  useReopenOrganization,
  useStartTransfer,
} from "../api/admin"
import { OptionSelect } from "./fields"
import { useRefusal } from "./labels"

/** Ownership transfer: the owner starts, the new owner accepts, the platform approves. */
export function TransferCard({ state }: { state: OwnershipState }) {
  const { t, i18n } = useTranslation("organization")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const refusal = useRefusal()
  const start = useStartTransfer()
  const cancel = useCancelTransfer()
  const [to, setTo] = useState(state.candidates[0]?.personId ?? "")
  const transfer = state.transfer
  const failed = start.isError
    ? start.error
    : cancel.isError
      ? cancel.error
      : null

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("ownership.transferTitle")}</h2>
        </CardTitle>
        <CardDescription>
          {t("ownership.transferText", { owner: state.ownerName })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ol className="flex flex-col gap-1 text-sm">
          <li>{t("ownership.stepStart")}</li>
          <li>{t("ownership.stepAccept")}</li>
          <li>{t("ownership.stepPlatform")}</li>
        </ol>
        {transfer ? (
          <p className="text-sm font-medium">
            {transfer.status === "awaiting_acceptance"
              ? t("ownership.awaitingAcceptance", {
                  name: transfer.toName,
                  date: formatDay(transfer.startedAt, locale),
                })
              : t("ownership.awaitingPlatform", { name: transfer.toName })}
          </p>
        ) : state.candidates.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("ownership.noCandidates")}
          </p>
        ) : (
          <OptionSelect
            label={t("ownership.to")}
            hint={t("ownership.toHint")}
            value={to}
            options={state.candidates.map((c) => ({
              id: c.personId,
              label: c.name,
            }))}
            onChange={setTo}
          />
        )}
        {failed ? <FieldError>{refusal(failed)}</FieldError> : null}
      </CardContent>
      <CardFooter>
        {transfer ? (
          <Button
            variant="outline"
            isPending={cancel.isPending}
            onPress={() => {
              cancel.mutate({ organizationId: state.organizationId })
            }}
          >
            {t("ownership.cancelTransfer")}
          </Button>
        ) : (
          <Button
            isPending={start.isPending}
            isDisabled={!to || state.closure !== null}
            onPress={() => {
              start.mutate({
                organizationId: state.organizationId,
                toPersonId: to,
              })
            }}
          >
            {t("ownership.startTransfer")}
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}

/** Closing with a preview of what stops; it takes effect at the period's end. */
export function ClosureCard({
  state,
  organizationName,
}: {
  state: OwnershipState
  organizationName: string
}) {
  const { t, i18n } = useTranslation(["organization", "shell"])
  const locale = i18n.resolvedLanguage ?? i18n.language
  const refusal = useRefusal()
  const close = useCloseOrganization()
  const reopen = useReopenOrganization()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [reason, setReason] = useState("")
  const { preview, closure } = state

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("ownership.closeTitle")}</h2>
        </CardTitle>
        <CardDescription>
          {closure
            ? t("ownership.closing", {
                date: formatCalendarDate(closure.effectiveOn, locale, "full"),
              })
            : t("ownership.closeText")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 text-sm">
          <dt>{t("ownership.previewMembers")}</dt>
          <dd className="text-end tabular-nums">{preview.activeMembers}</dd>
          <dt>{t("ownership.previewSessions")}</dt>
          <dd className="text-end tabular-nums">{preview.upcomingSessions}</dd>
          <dt>{t("ownership.previewPackages")}</dt>
          <dd className="text-end tabular-nums">{preview.openPackages}</dd>
          <dt>{t("ownership.previewDebts")}</dt>
          <dd className="text-end tabular-nums">{preview.openDebts}</dd>
        </dl>
        {reopen.isError ? (
          <FieldError>{refusal(reopen.error)}</FieldError>
        ) : null}
      </CardContent>
      <CardFooter>
        {closure ? (
          <Button
            isPending={reopen.isPending}
            onPress={() => {
              reopen.mutate({ organizationId: state.organizationId })
            }}
          >
            {t("ownership.reopen")}
          </Button>
        ) : (
          <DialogTrigger
            isOpen={open}
            onOpenChange={(value) => {
              setOpen(value)
              if (!value) {
                close.reset()
                setName("")
              }
            }}
          >
            <Button variant="destructive" isDisabled={state.transfer !== null}>
              {t("ownership.close")}
            </Button>
            <Dialog closeLabel={t("shell:close")} className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{t("ownership.closeConfirmTitle")}</DialogTitle>
                <DialogDescription>
                  {t("ownership.closeConfirmText", {
                    members: preview.activeMembers,
                    sessions: preview.upcomingSessions,
                  })}
                </DialogDescription>
              </DialogHeader>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="close-reason">
                    {t("ownership.reason")}
                  </FieldLabel>
                  <Textarea
                    id="close-reason"
                    rows={2}
                    maxLength={300}
                    value={reason}
                    onChange={(event) => {
                      setReason(event.target.value)
                    }}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="close-name">
                    {t("ownership.typeName")}
                  </FieldLabel>
                  <Input
                    id="close-name"
                    value={name}
                    autoComplete="off"
                    onChange={(event) => {
                      setName(event.target.value)
                    }}
                  />
                  <FieldDescription>
                    {t("ownership.typeNameHint", { name: organizationName })}
                  </FieldDescription>
                </Field>
                {close.isError ? (
                  <FieldError>{refusal(close.error)}</FieldError>
                ) : null}
              </FieldGroup>
              <DialogFooter closeLabel={t("ownership.cancel")}>
                <Button
                  variant="destructive"
                  isPending={close.isPending}
                  isDisabled={name.trim() !== organizationName}
                  onPress={() => {
                    close.mutate(
                      {
                        organizationId: state.organizationId,
                        confirmName: name,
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
                  {t("ownership.closeConfirm")}
                </Button>
              </DialogFooter>
            </Dialog>
          </DialogTrigger>
        )}
      </CardFooter>
    </Card>
  )
}
