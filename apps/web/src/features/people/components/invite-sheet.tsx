import { useMutation } from "@tanstack/react-query"
import { useStore } from "@tanstack/react-form"
import { useEffect, useRef } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"

import { Warning } from "@/components/desk/program-parts"
import { SwitchRow } from "@/components/desk/program-options"
import {
  ProgramSheetBody,
  ProgramSheetFoot,
  ProgramSheetHead,
} from "@/components/desk/program-sheet"
import { useAppForm } from "@/components/forms/app-form"
import { ApiRequestError } from "@/lib/api/client"
import { useRefusalText } from "@/lib/refusal"

import { inviteForm } from "../api/forms"
import { inviteMutation } from "../api/queries"

/**
 * Invites a member by e-mail (target `#sheet2`): the member completes their own name
 * and phone. The switch says whether they start active once they accept.
 */
export function InviteSheet({
  centerId,
  activeCount,
  limit,
  onClose,
  onDone,
}: {
  centerId: string
  activeCount: number
  limit: number | null
  onClose: () => void
  onDone: (notice: string) => void
}) {
  const { t } = useTranslation("center")
  const refusal = useRefusalText()
  const invite = useMutation(inviteMutation)
  const form = useAppForm({
    defaultValues: { email: "", activate: true },
    validators: { onSubmit: inviteForm },
    onSubmit: async ({ value }) => {
      const email = value.email.trim()
      if (email === "") {
        onDone(t("members.sheet.required"))
        return
      }
      try {
        await invite.mutateAsync({ centerId, email, activate: value.activate })
        onDone(t("members.sheet.sent"))
      } catch (failure) {
        if (
          failure instanceof ApiRequestError &&
          failure.reason === "already_member"
        ) {
          onDone(t("members.sheet.exists"))
        }
      }
    },
  })
  const activate = useStore(form.store, (s) => s.values.activate)
  const emailRef = useRef<HTMLInputElement>(null)

  // The sheet opens on its address, as the target focuses the sheet's first field.
  useEffect(() => {
    emailRef.current?.focus()
  }, [])

  return (
    <form.AppForm>
      <form.Form className="flex min-h-0 flex-1 flex-col">
        <ProgramSheetHead
          title={t("members.sheet.title")}
          description={t("members.sheet.description")}
        />
        <ProgramSheetBody>
          <Field className="gap-1.5">
            <FieldLabel htmlFor="s-eposta">
              {t("members.sheet.email")}
            </FieldLabel>
            <form.AppField name="email">
              {(field) => (
                <field.TextInput
                  ref={emailRef}
                  id="s-eposta"
                  type="email"
                  autoComplete="off"
                  placeholder={t("members.sheet.placeholder")}
                />
              )}
            </form.AppField>
          </Field>
          <SwitchRow
            title={t("members.sheet.activate")}
            description={t("members.sheet.limit", {
              active: activeCount,
              limit: limit ?? "∞",
            })}
            isSelected={activate}
            onChange={(on) => {
              form.setFieldValue("activate", on)
            }}
          />
          {invite.isError &&
          !(
            invite.error instanceof ApiRequestError &&
            invite.error.reason === "already_member"
          ) ? (
            <Warning>{refusal(invite.error)}</Warning>
          ) : null}
        </ProgramSheetBody>
        <ProgramSheetFoot>
          <Button variant="outline" onPress={onClose}>
            {t("members.sheet.cancel")}
          </Button>
          <Button type="submit" isDisabled={invite.isPending}>
            {t("members.sheet.send")}
          </Button>
        </ProgramSheetFoot>
      </form.Form>
    </form.AppForm>
  )
}
