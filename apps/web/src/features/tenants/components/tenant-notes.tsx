import type { TenantNote } from "@workspace/contracts/platform"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"

import { useAppForm } from "@/components/forms/app-form"
import { formatDay } from "@/lib/intl"

import { useAddTenantNote } from "../api/queries"

/** The platform team's notes, newest first, and a field for the next one. */
export function TenantNotes({
  organizationId,
  notes,
}: {
  organizationId: string
  notes: readonly TenantNote[]
}) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const add = useAddTenantNote(organizationId)
  const form = useAppForm({
    defaultValues: { body: "" },
    onSubmit: ({ value, formApi }) => {
      const text = value.body.trim()
      if (text === "") return
      add.mutate(text, {
        onSuccess: () => {
          formApi.reset()
        },
      })
    },
  })

  return (
    <div className="flex flex-col gap-4">
      <form.AppForm>
        <form.Form>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="tenant-note">
                {t("tenant.newNote")}
              </FieldLabel>
              <form.AppField name="body">
                {(field) => (
                  <field.TextAreaInput
                    id="tenant-note"
                    required
                    maxLength={1000}
                    placeholder={t("tenant.newNoteHint")}
                  />
                )}
              </form.AppField>
              {add.isError ? (
                <FieldError>{t("tenant.noteFailed")}</FieldError>
              ) : null}
            </Field>
            <Field orientation="horizontal">
              <Button type="submit" size="sm" isDisabled={add.isPending}>
                {t("tenant.addNote")}
              </Button>
            </Field>
          </FieldGroup>
        </form.Form>
      </form.AppForm>
      {notes.length === 0 ? (
        <p className="text-muted-foreground">{t("tenant.noNotes")}</p>
      ) : (
        <ol className="flex flex-col divide-y">
          {notes.map((note) => (
            <li key={note.id} className="flex flex-col gap-1 py-3 last:pb-0">
              <p className="whitespace-pre-line">{note.body}</p>
              <p className="text-muted-foreground">
                {note.authorName} ·{" "}
                <time dateTime={note.createdAt}>
                  {formatDay(note.createdAt, locale)}
                </time>
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
