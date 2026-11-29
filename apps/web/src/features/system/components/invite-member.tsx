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
import { Input } from "@workspace/ui/components/input"

import { ApiRequestError } from "@/lib/api/client"

import { useInviteMember } from "../api/team"
import { RoleChoice } from "./role-choice"

/** Adds a person to the platform team; the platform owner's alone (ADR-003). */
export function InviteMember() {
  const { t } = useTranslation(["platform", "shell"])
  const [open, setOpen] = useState(false)
  const [role, setRole] = useState<PlatformRole>("platform_manager")
  const invite = useInviteMember()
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
        <form
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            const form = new FormData(event.currentTarget)
            const value = (name: string) => {
              const v = form.get(name)
              return typeof v === "string" ? v.trim() : ""
            }
            invite.mutate(
              {
                firstName: value("firstName"),
                lastName: value("lastName"),
                email: value("email"),
                role,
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
            <DialogTitle>{t("team.inviteTitle")}</DialogTitle>
            <DialogDescription>{t("team.inviteText")}</DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="member-first">
                  {t("team.firstName")}
                </FieldLabel>
                <Input
                  id="member-first"
                  name="firstName"
                  required
                  autoComplete="off"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="member-last">
                  {t("team.lastName")}
                </FieldLabel>
                <Input
                  id="member-last"
                  name="lastName"
                  required
                  autoComplete="off"
                />
              </Field>
            </div>
            <Field data-invalid={member || undefined}>
              <FieldLabel htmlFor="member-email">{t("team.email")}</FieldLabel>
              <Input
                id="member-email"
                name="email"
                type="email"
                required
                autoComplete="off"
                aria-invalid={member || undefined}
              />
              {member ? (
                <FieldError>{t("team.alreadyMember")}</FieldError>
              ) : null}
            </Field>
            <RoleChoice id="member-role" value={role} onChange={setRole} />
            {invite.isError && !member ? (
              <FieldError>{t("team.failed")}</FieldError>
            ) : null}
          </FieldGroup>
          <DialogFooter closeLabel={t("team.cancel")}>
            <Button type="submit" isDisabled={invite.isPending}>
              {t("team.inviteSubmit")}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </DialogTrigger>
  )
}
