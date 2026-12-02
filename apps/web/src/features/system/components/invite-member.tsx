import type { PlatformRole } from "@workspace/contracts/person"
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
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"

import { useAppForm } from "@/components/forms/app-form"
import { ApiRequestError } from "@/lib/api/client"

import { useInviteMember } from "../api/team"
import { RoleChoice } from "./role-choice"

const firstRole: PlatformRole = "platform_manager"

/** Adds a person to the platform team; the platform owner's alone (ADR-003). */
export function InviteMember() {
  const { t } = useTranslation(["platform", "shell"])
  const [open, setOpen] = useState(false)
  const invite = useInviteMember()
  const form = useAppForm({
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      role: firstRole,
    },
    onSubmit: ({ value, formApi }) => {
      invite.mutate(
        {
          firstName: value.firstName.trim(),
          lastName: value.lastName.trim(),
          email: value.email.trim(),
          role: value.role,
        },
        {
          onSuccess: () => {
            setOpen(false)
            formApi.reset()
          },
        }
      )
    },
  })
  const member =
    invite.error instanceof ApiRequestError &&
    invite.error.reason === "already_member"

  return (
    <DialogTrigger
      isOpen={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) invite.reset()
      }}
    >
      <Button>{t("team.invite")}</Button>
      <Dialog closeLabel={t("shell:close")} className="sm:max-w-md">
        <form.AppForm>
          <form.Form className="gap-6">
            <DialogHeader>
              <DialogTitle>{t("team.inviteTitle")}</DialogTitle>
              <DialogDescription>{t("team.inviteText")}</DialogDescription>
            </DialogHeader>
            <FieldGroup>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="member-first">
                    {t("team.firstName")}
                  </FieldLabel>
                  <form.AppField name="firstName">
                    {(field) => (
                      <field.TextInput
                        id="member-first"
                        required
                        autoComplete="off"
                      />
                    )}
                  </form.AppField>
                </Field>
                <Field>
                  <FieldLabel htmlFor="member-last">
                    {t("team.lastName")}
                  </FieldLabel>
                  <form.AppField name="lastName">
                    {(field) => (
                      <field.TextInput
                        id="member-last"
                        required
                        autoComplete="off"
                      />
                    )}
                  </form.AppField>
                </Field>
              </div>
              <Field data-invalid={member || undefined}>
                <FieldLabel htmlFor="member-email">
                  {t("team.email")}
                </FieldLabel>
                <form.AppField name="email">
                  {(field) => (
                    <field.TextInput
                      id="member-email"
                      type="email"
                      required
                      autoComplete="off"
                      aria-invalid={member || undefined}
                    />
                  )}
                </form.AppField>
                {member ? (
                  <FieldError>{t("team.alreadyMember")}</FieldError>
                ) : null}
              </Field>
              <form.Field name="role">
                {(field) => (
                  <RoleChoice
                    id="member-role"
                    value={field.state.value}
                    onChange={field.handleChange}
                  />
                )}
              </form.Field>
              {invite.isError && !member ? (
                <FieldError>{t("team.failed")}</FieldError>
              ) : null}
            </FieldGroup>
            <DialogFooter closeLabel={t("team.cancel")}>
              <Button type="submit" isDisabled={invite.isPending}>
                {t("team.inviteSubmit")}
              </Button>
            </DialogFooter>
          </form.Form>
        </form.AppForm>
      </Dialog>
    </DialogTrigger>
  )
}
