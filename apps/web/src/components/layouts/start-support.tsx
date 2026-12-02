import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { LifeBuoyIcon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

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

import { useAppForm } from "@/components/forms/app-form"
import { useStartSupport } from "@/features/support/api/queries"
import { platformSettingsQuery } from "@/features/system/api/settings"
import { ApiRequestError } from "@/lib/api/client"

/**
 * "Destek olarak aç": opens a tenant's Yönetim shell read only for 30 minutes,
 * with a reason that goes to the session log (ADR-001). Kept beside the support
 * banner, since both belong to the shell rather than to one module.
 */
export function StartSupport({
  organizationId,
  organizationName,
  ticket,
}: {
  organizationId: string
  organizationName: string
  ticket?: { id: string; subject: string }
}) {
  const { t } = useTranslation(["platform", "shell"])
  const minutes = useQuery(platformSettingsQuery).data?.supportSessionMinutes
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const start = useStartSupport()
  const form = useAppForm({
    defaultValues: {
      reason:
        ticket === undefined
          ? ""
          : t("support.start.forTicket", { subject: ticket.subject }),
    },
    onSubmit: ({ value, formApi }) => {
      start.mutate(
        Object.assign(
          { organizationId, reason: value.reason.trim() },
          ticket === undefined ? {} : { ticketId: ticket.id }
        ),
        {
          onSuccess: () => {
            setOpen(false)
            formApi.reset()
            void navigate({ to: "/management" })
          },
        }
      )
    },
  })
  const reason =
    start.error instanceof ApiRequestError ? start.error.reason : undefined

  return (
    <DialogTrigger isOpen={open} onOpenChange={setOpen}>
      <Button variant="outline" size="sm">
        <LifeBuoyIcon data-icon="inline-start" />
        {t("support.start.open")}
      </Button>
      <Dialog closeLabel={t("shell:close")} className="sm:max-w-md">
        <form.AppForm>
          <form.Form className="gap-6">
            <DialogHeader>
              <DialogTitle>{t("support.start.title")}</DialogTitle>
              <DialogDescription>
                {minutes === undefined
                  ? t("support.start.textShort", { name: organizationName })
                  : t("support.start.text", {
                      name: organizationName,
                      minutes,
                    })}
              </DialogDescription>
            </DialogHeader>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="support-reason">
                  {t("support.reason")}
                </FieldLabel>
                <form.AppField name="reason">
                  {(field) => (
                    <field.TextInput
                      id="support-reason"
                      required
                      autoComplete="off"
                      aria-describedby="support-reason-hint"
                    />
                  )}
                </form.AppField>
                <FieldDescription id="support-reason-hint">
                  {t("support.start.reasonHint")}
                </FieldDescription>
              </Field>
              {start.isError ? (
                <FieldError>
                  {reason === "has_binding"
                    ? t("support.start.hasBinding")
                    : reason === "support_active"
                      ? t("support.start.active")
                      : t("support.failed")}
                </FieldError>
              ) : null}
            </FieldGroup>
            <DialogFooter closeLabel={t("support.cancel")}>
              <Button type="submit" isDisabled={start.isPending}>
                {t("support.start.submit")}
              </Button>
            </DialogFooter>
          </form.Form>
        </form.AppForm>
      </Dialog>
    </DialogTrigger>
  )
}
