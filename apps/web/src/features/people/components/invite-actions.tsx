import { useMutation } from "@tanstack/react-query"
import type { Person } from "@workspace/contracts/person"
import { MailIcon, UserPlusIcon } from "lucide-react"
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
import { Input } from "@workspace/ui/components/input"

import { useRefusalText } from "@/lib/refusal"

import { inviteForm } from "../api/forms"
import { inviteMutation, resendInviteMutation } from "../api/queries"

/** Invites a new member to the center; the account starts from the e-mail. */
export function InviteMember({ centerId }: { centerId: string }) {
  const { t } = useTranslation(["center", "shell"])
  const refusal = useRefusalText()
  const [open, setOpen] = useState(false)
  const invite = useMutation(inviteMutation)

  return (
    <DialogTrigger
      isOpen={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) invite.reset()
      }}
    >
      <Button>
        <UserPlusIcon data-icon="inline-start" />
        {t("members.invite")}
      </Button>
      <Dialog closeLabel={t("shell:close")} className="sm:max-w-md">
        <form
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            const data = Object.fromEntries(new FormData(event.currentTarget))
            const parsed = inviteForm.safeParse(data)
            if (!parsed.success) return
            invite.mutate(
              { ...parsed.data, centerId },
              {
                onSuccess: () => {
                  setOpen(false)
                },
              }
            )
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("members.inviteTitle")}</DialogTitle>
            <DialogDescription>{t("members.inviteText")}</DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="invite-first">
                  {t("members.firstName")}
                </FieldLabel>
                <Input
                  id="invite-first"
                  name="firstName"
                  required
                  autoComplete="off"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="invite-last">
                  {t("members.lastName")}
                </FieldLabel>
                <Input
                  id="invite-last"
                  name="lastName"
                  required
                  autoComplete="off"
                />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="invite-email">
                {t("members.email")}
              </FieldLabel>
              <Input
                id="invite-email"
                name="email"
                type="email"
                required
                autoComplete="off"
                aria-describedby="invite-email-hint"
              />
              <FieldDescription id="invite-email-hint">
                {t("members.emailHint")}
              </FieldDescription>
            </Field>
            {invite.isError ? (
              <FieldError>{refusal(invite.error)}</FieldError>
            ) : null}
          </FieldGroup>
          <DialogFooter closeLabel={t("form.cancel")}>
            <Button type="submit" isDisabled={invite.isPending}>
              {t("members.send")}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </DialogTrigger>
  )
}

/** Sends the pending invitation again; shows that it went. */
export function ResendInvite({
  person,
  organizationId,
  size = "sm",
}: {
  person: Person
  organizationId: string
  size?: "sm" | "default"
}) {
  const { t } = useTranslation("center")
  const resend = useMutation(resendInviteMutation)
  if (person.accountStatus !== "invited") return null
  const name = `${person.firstName} ${person.lastName}`
  return (
    <Button
      variant="outline"
      size={size}
      isDisabled={resend.isPending || resend.isSuccess}
      aria-label={
        resend.isSuccess
          ? t("members.resent")
          : t("members.resendFor", { name })
      }
      onPress={() => {
        resend.mutate({ organizationId, personId: person.id })
      }}
    >
      <MailIcon data-icon="inline-start" />
      {resend.isSuccess ? t("members.resent") : t("members.resend")}
    </Button>
  )
}
