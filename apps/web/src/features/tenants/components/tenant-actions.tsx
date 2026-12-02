import { useStore } from "@tanstack/react-form"
import type {
  Subscription,
  Suspension,
  Tenant,
} from "@workspace/contracts/platform"
import { graceLimitDays } from "@workspace/contracts/platform"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Status } from "@workspace/ui/components/status"
import { Button } from "@workspace/ui/components/button"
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
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { Label } from "@workspace/ui/components/label"

import { useAppForm } from "@/components/forms/app-form"
import { StartSupport } from "@/components/layouts/start-support"
import { usePlatformRole } from "@/features/bindings/api/platform-role"
import { useGrantGrace } from "@/features/subscriptions/api/queries"

import { useStatusLabels } from "../api/labels"
import {
  useResendInvite,
  useResumeOrganization,
  useSuspendOrganization,
} from "../api/queries"

const graceChoices = [3, 7, 14] as const
type GraceDays = (typeof graceChoices)[number]

/**
 * What the platform team can do to one organization. Owner and manager both
 * suspend and lift, give grace and resend the invitation (ADR-003). The backend
 * checks again (ADR-024).
 */
export function TenantActions({
  tenant,
  subscription,
  suspension,
}: {
  tenant: Tenant
  subscription: Subscription | null
  suspension: Suspension | null
}) {
  const team = usePlatformRole() !== null
  const { organization } = tenant
  const suspended = organization.status === "suspended"
  const invited = tenant.owner.status === "invited"
  const late = subscription?.status === "past_due"
  if (!team) return null

  return (
    <div className="flex flex-wrap gap-2">
      {suspended ? (
        <ResumeOrganization tenant={tenant} suspension={suspension} />
      ) : null}
      {!suspended && !invited ? <SuspendOrganization tenant={tenant} /> : null}
      {late && !suspended ? (
        <GrantGrace tenant={tenant} subscription={subscription} />
      ) : null}
      {invited ? <ResendInvite tenant={tenant} /> : null}
      <StartSupport
        organizationId={organization.id}
        organizationName={organization.name}
      />
    </div>
  )
}

function SuspendOrganization({ tenant }: { tenant: Tenant }) {
  const { t } = useTranslation(["platform", "shell"])
  const [open, setOpen] = useState(false)
  const { organization } = tenant
  const suspend = useSuspendOrganization(organization.id)
  const form = useAppForm({
    defaultValues: { reason: "" },
    onSubmit: ({ value, formApi }) => {
      suspend.mutate(value.reason.trim(), {
        onSuccess: () => {
          setOpen(false)
          formApi.reset()
        },
      })
    },
  })

  return (
    <DialogTrigger isOpen={open} onOpenChange={setOpen}>
      <Button variant="destructive" size="sm">
        {t("actions.suspend")}
      </Button>
      <Dialog closeLabel={t("shell:close")} className="sm:max-w-md">
        <form.AppForm>
          <form.Form className="gap-6">
            <DialogHeader>
              <DialogTitle>{t("actions.suspendTitle")}</DialogTitle>
              <DialogDescription>
                {t("actions.suspendText", { name: organization.name })}
              </DialogDescription>
            </DialogHeader>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="suspend-reason">
                  {t("actions.reason")}
                </FieldLabel>
                <form.AppField name="reason">
                  {(field) => (
                    <field.TextInput
                      id="suspend-reason"
                      required
                      autoComplete="off"
                      aria-describedby="suspend-reason-hint"
                    />
                  )}
                </form.AppField>
                <FieldDescription id="suspend-reason-hint">
                  {t("actions.reasonShown")}
                </FieldDescription>
              </Field>
              {suspend.isError ? (
                <FieldError>{t("actions.failed")}</FieldError>
              ) : null}
            </FieldGroup>
            <DialogFooter closeLabel={t("create.cancel")}>
              <Button
                type="submit"
                variant="destructive"
                isDisabled={suspend.isPending}
              >
                {t("actions.suspend")}
              </Button>
            </DialogFooter>
          </form.Form>
        </form.AppForm>
      </Dialog>
    </DialogTrigger>
  )
}

function ResumeOrganization({
  tenant,
  suspension,
}: {
  tenant: Tenant
  suspension: Suspension | null
}) {
  const { t } = useTranslation(["platform", "shell"])
  const statusLabels = useStatusLabels()
  const [open, setOpen] = useState(false)
  const { organization } = tenant
  const resume = useResumeOrganization(organization.id)

  return (
    <DialogTrigger isOpen={open} onOpenChange={setOpen}>
      <Button variant="outline" size="sm">
        {t("actions.resume")}
      </Button>
      <Dialog closeLabel={t("shell:close")} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("actions.resumeTitle")}</DialogTitle>
          <DialogDescription>
            {t("actions.resumeText", {
              name: organization.name,
              status: statusLabels[suspension?.previousStatus ?? "active"],
            })}
          </DialogDescription>
        </DialogHeader>
        {resume.isError ? <FieldError>{t("actions.failed")}</FieldError> : null}
        <DialogFooter closeLabel={t("create.cancel")}>
          <Button
            isDisabled={resume.isPending}
            onPress={() => {
              resume.mutate(undefined, {
                onSuccess: () => {
                  setOpen(false)
                },
              })
            }}
          >
            {t("actions.resume")}
          </Button>
        </DialogFooter>
      </Dialog>
    </DialogTrigger>
  )
}

function GrantGrace({
  tenant,
  subscription,
}: {
  tenant: Tenant
  subscription: Subscription
}) {
  const { t } = useTranslation(["platform", "shell"])
  const [open, setOpen] = useState(false)
  const left = graceLimitDays - subscription.graceDays
  const choices = graceChoices.filter((d) => d <= left)

  if (choices.length === 0) {
    return (
      <p className="text-muted-foreground">
        {t("actions.graceSpent", { max: graceLimitDays })}
      </p>
    )
  }
  return (
    <DialogTrigger isOpen={open} onOpenChange={setOpen}>
      <Button variant="outline" size="sm">
        {t("actions.grace")}
      </Button>
      <Dialog closeLabel={t("shell:close")} className="sm:max-w-md">
        <GrantGraceForm
          tenant={tenant}
          subscription={subscription}
          choices={choices}
          onDone={() => {
            setOpen(false)
          }}
        />
      </Dialog>
    </DialogTrigger>
  )
}

const firstGrace: GraceDays = 3

function GrantGraceForm({
  tenant,
  subscription,
  choices,
  onDone,
}: {
  tenant: Tenant
  subscription: Subscription
  choices: readonly GraceDays[]
  onDone: () => void
}) {
  const { t } = useTranslation("platform")
  const grant = useGrantGrace()
  const form = useAppForm({
    defaultValues: { days: choices[0] ?? firstGrace, reason: "" },
    onSubmit: ({ value }) => {
      grant.mutate(
        {
          organizationId: tenant.organization.id,
          days: value.days,
          reason: value.reason.trim(),
        },
        { onSuccess: onDone }
      )
    },
  })
  const days = useStore(form.store, (state) => state.values.days)

  return (
    <form.AppForm>
      <form.Form className="gap-6">
        <DialogHeader>
          <DialogTitle>{t("actions.grace")}</DialogTitle>
          <DialogDescription>
            {t("actions.graceText", {
              name: tenant.organization.name,
              used: subscription.graceDays,
              max: graceLimitDays,
            })}
          </DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <Label id="grace-days" className="text-sm font-medium">
              {t("actions.graceDays")}
            </Label>
            <ToggleGroup
              aria-labelledby="grace-days"
              variant="outline"
              selectionMode="single"
              disallowEmptySelection
              selectedKeys={[String(days)]}
              onSelectionChange={(keys) => {
                const next = choices.find((d) => keys.has(String(d)))
                if (next) form.setFieldValue("days", next)
              }}
            >
              {choices.map((d) => (
                <ToggleGroupItem key={d} id={String(d)}>
                  {t("subscriptions.days", { count: d })}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Field>
          <Field>
            <FieldLabel htmlFor="grace-reason">
              {t("actions.reason")}
            </FieldLabel>
            <form.AppField name="reason">
              {(field) => (
                <field.TextInput
                  id="grace-reason"

                  required
                  autoComplete="off"
                />
              )}
            </form.AppField>
          </Field>
          {grant.isError ? (
            <FieldError>{t("actions.failed")}</FieldError>
          ) : null}
        </FieldGroup>
        <DialogFooter closeLabel={t("create.cancel")}>
          <Button type="submit" isDisabled={grant.isPending}>
            {t("actions.grace")}
          </Button>
        </DialogFooter>
      </form.Form>
    </form.AppForm>
  )
}

function ResendInvite({ tenant }: { tenant: Tenant }) {
  const { t } = useTranslation("platform")
  const resend = useResendInvite(tenant.organization.id)

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        isDisabled={resend.isPending}
        onPress={() => {
          resend.mutate()
        }}
      >
        {t("actions.resendInvite")}
      </Button>
      <Status className="text-muted-foreground">
        {resend.data
          ? t("actions.inviteSent", { email: resend.data.email })
          : resend.isError
            ? t("actions.failed")
            : null}
      </Status>
    </div>
  )
}
