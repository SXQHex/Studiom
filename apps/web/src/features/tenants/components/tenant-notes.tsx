import type { TenantNote } from "@workspace/contracts/platform"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Textarea } from "@workspace/ui/components/textarea"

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
  const [body, setBody] = useState("")

  return (
    <div className="flex flex-col gap-4">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const text = body.trim()
          if (text === "") return
          add.mutate(text, {
            onSuccess: () => {
              setBody("")
            },
          })
        }}
      >
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="tenant-note">{t("tenant.newNote")}</FieldLabel>
            <Textarea
              id="tenant-note"
              name="body"
              required
              maxLength={1000}
              placeholder={t("tenant.newNoteHint")}
              value={body}
              onChange={(event) => {
                setBody(event.target.value)
              }}
            />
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
      </form>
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
