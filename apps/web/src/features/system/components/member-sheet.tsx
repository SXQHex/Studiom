import type { PlatformMember } from "@workspace/contracts/platform"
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
import { FieldError } from "@workspace/ui/components/field"
import {
  Sheet,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"

import { useAppForm } from "@/components/forms/app-form"
import { ApiRequestError } from "@/lib/api/client"
import { formatDay } from "@/lib/intl"

import { useChangeMemberRole, useRemoveMember } from "../api/team"
import { useTeamLabels } from "./labels"
import { RoleChoice } from "./role-choice"

/** One person of the team; the owner changes their role or removes them. */
export function MemberSheet({
  member,
  canManage,
  onClose,
}: {
  member: PlatformMember | undefined
  canManage: boolean
  onClose: () => void
}) {
  const { t } = useTranslation(["platform", "shell"])

  return (
    <Sheet
      isOpen={member !== undefined}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      closeLabel={t("shell:close")}
      className="sm:max-w-md"
    >
      {member === undefined ? null : (
        // Keyed: another person starts from their own role.
        <MemberDetails
          key={member.bindingId}
          member={member}
          canManage={canManage}
          onRemoved={onClose}
        />
      )}
    </Sheet>
  )
}

function MemberDetails({
  member,
  canManage,
  onRemoved,
}: {
  member: PlatformMember
  canManage: boolean
  onRemoved: () => void
}) {
  const { t, i18n } = useTranslation(["platform", "shell"])
  const locale = i18n.resolvedLanguage ?? i18n.language
  const labels = useTeamLabels()
  const change = useChangeMemberRole()
  const form = useAppForm({
    defaultValues: { role: member.role },
    onSubmit: ({ value }) => {
      if (value.role === member.role) return
      change.mutate({ bindingId: member.bindingId, role: value.role })
    },
  })
  const lastOwner =
    change.error instanceof ApiRequestError &&
    change.error.reason === "last_owner"

  return (
    <>
      <SheetHeader>
        <SheetTitle>{member.name}</SheetTitle>
        <SheetDescription>{member.email}</SheetDescription>
      </SheetHeader>
      <div className="flex flex-col gap-6 px-4 text-sm">
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
          <dt className="text-muted-foreground">{t("team.columns.role")}</dt>
          <dd>{labels.role[member.role]}</dd>
          <dt className="text-muted-foreground">{t("team.columns.status")}</dt>
          <dd>{labels.status[member.status]}</dd>
          <dt className="text-muted-foreground">{t("team.columns.since")}</dt>
          <dd className="tabular-nums">{formatDay(member.since, locale)}</dd>
        </dl>
        {canManage ? (
          <form.AppForm>
            <form.Form className="gap-4">
              <form.Field name="role">
                {(field) => (
                  <RoleChoice
                    id="member-sheet-role"
                    value={field.state.value}
                    onChange={field.handleChange}
                  />
                )}
              </form.Field>
              {change.isError ? (
                <FieldError>
                  {lastOwner ? t("team.lastOwner") : t("team.failed")}
                </FieldError>
              ) : null}
              <Button
                type="submit"
                variant="outline"
                className="self-start"
                // Pending, not disabled: a disabled button drops the focus, and
                // with it Escape, out of the panel.
                isPending={change.isPending}
              >
                {t("team.saveRole")}
              </Button>
            </form.Form>
          </form.AppForm>
        ) : (
          <p className="text-muted-foreground">{t("team.ownerOnly")}</p>
        )}
      </div>
      {canManage ? (
        <SheetFooter>
          <RemoveMember member={member} onRemoved={onRemoved} />
        </SheetFooter>
      ) : null}
    </>
  )
}

function RemoveMember({
  member,
  onRemoved,
}: {
  member: PlatformMember
  onRemoved: () => void
}) {
  const { t } = useTranslation(["platform", "shell"])
  const [open, setOpen] = useState(false)
  const remove = useRemoveMember()
  const lastOwner =
    remove.error instanceof ApiRequestError &&
    remove.error.reason === "last_owner"

  return (
    <DialogTrigger
      isOpen={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) remove.reset()
      }}
    >
      <Button variant="destructive">{t("team.remove")}</Button>
      <Dialog closeLabel={t("shell:close")} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("team.removeTitle")}</DialogTitle>
          <DialogDescription>
            {t("team.removeText", { name: member.name })}
          </DialogDescription>
        </DialogHeader>
        {remove.isError ? (
          <FieldError>
            {lastOwner ? t("team.lastOwner") : t("team.failed")}
          </FieldError>
        ) : null}
        <DialogFooter closeLabel={t("team.cancel")}>
          <Button
            variant="destructive"
            isDisabled={remove.isPending}
            onPress={() => {
              remove.mutate(member.bindingId, {
                onSuccess: () => {
                  setOpen(false)
                  onRemoved()
                },
              })
            }}
          >
            {t("team.remove")}
          </Button>
        </DialogFooter>
      </Dialog>
    </DialogTrigger>
  )
}
