import { useStore } from "@tanstack/react-form"
import type { MessageTemplate } from "@workspace/contracts/organization-admin"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  Sheet,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { StateView } from "@workspace/ui/components/state-view"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { Textarea } from "@workspace/ui/components/textarea"

import { useAppForm } from "@/components/forms/app-form"
import { useSaveTemplate, useSetTemplateStatus } from "../api/queries"
import { useDefinitionLabels, useRefusal } from "./labels"

/** Fields a text names, such as `{member_name}`. */
function fieldsIn(text: string): Set<string> {
  return new Set([...text.matchAll(/\{([a-z_]+)\}/g)].map((m) => m[1] ?? ""))
}

/** The e-mail texts; choosing one opens it for editing. */
export function TemplateTable({
  templates,
  label,
  onOpen,
}: {
  templates: readonly MessageTemplate[]
  label: string
  onOpen: (id: string) => void
}) {
  const { t } = useTranslation("organization")
  const labels = useDefinitionLabels()
  return (
    <Table
      aria-label={label}
      className="min-w-[40rem]"
      onRowAction={(key) => {
        onOpen(String(key))
      }}
    >
      <TableHeader>
        <TableHead isRowHeader>{t("templates.columns.name")}</TableHead>
        <TableHead>{t("templates.columns.kind")}</TableHead>
        <TableHead>{t("templates.columns.subject")}</TableHead>
        <TableHead>{t("templates.columns.status")}</TableHead>
      </TableHeader>
      <TableBody
        items={templates}
        renderEmptyState={() => (
          <StateView kind="empty" title={t("templates.empty")} />
        )}
      >
        {(tpl) => (
          <TableRow id={tpl.id}>
            <TableCell>
              <span className="font-medium">{labels.template[tpl.key]}</span>
            </TableCell>
            <TableCell>{labels.templateKind[tpl.kind]}</TableCell>
            <TableCell className="max-w-72 truncate">{tpl.subject}</TableCell>
            <TableCell>
              <Badge
                variant={tpl.status === "active" ? "secondary" : "outline"}
              >
                {tpl.status === "active"
                  ? t("templates.active")
                  : t("templates.archived")}
              </Badge>
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}

/** One e-mail text: its subject, its body and the fields it must keep. */
export function TemplateSheet({
  template,
  onClose,
}: {
  template: MessageTemplate | undefined
  onClose: () => void
}) {
  const { t } = useTranslation(["organization", "shell"])
  return (
    <Sheet
      isOpen={template !== undefined}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      closeLabel={t("shell:close")}
      className="sm:max-w-lg"
    >
      {template ? (
        <TemplateForm key={template.id} template={template} onDone={onClose} />
      ) : null}
    </Sheet>
  )
}

function TemplateForm({
  template,
  onDone,
}: {
  template: MessageTemplate
  onDone: () => void
}) {
  const { t } = useTranslation("organization")
  const labels = useDefinitionLabels()
  const refusal = useRefusal()
  const save = useSaveTemplate()
  const status = useSetTemplateStatus()
  const form = useAppForm({
    defaultValues: {
      subject: template.subject,
      body: template.body,
    },
    onSubmit: () => {
      if (missing.length > 0) return
      save.mutate({ id: template.id, subject, body }, { onSuccess: onDone })
    },
  })
  const subject = useStore(form.store, (state) => state.values.subject)
  const body = useStore(form.store, (state) => state.values.body)
  const used = fieldsIn(`${subject} ${body}`)
  const missing = template.requiredFields.filter((f) => !used.has(f))
  const archived = template.status === "archived"

  return (
    <>
      <SheetHeader>
        <SheetTitle>{labels.template[template.key]}</SheetTitle>
        <SheetDescription>
          {template.kind === "transactional"
            ? t("templates.transactionalText")
            : t("templates.reminderText")}
        </SheetDescription>
      </SheetHeader>
      <form.AppForm>
        <form.Form className="gap-6 px-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="template-subject">
                {t("templates.columns.subject")}
              </FieldLabel>
              <Input
                id="template-subject"
                value={subject}
                onChange={(event) => {
                  form.setFieldValue("subject", event.target.value)
                }}
              />
            </Field>
            <Field data-invalid={missing.length > 0 ? true : undefined}>
              <FieldLabel htmlFor="template-body">
                {t("templates.body")}
              </FieldLabel>
              <Textarea
                id="template-body"
                rows={6}
                value={body}
                aria-invalid={missing.length > 0}
                aria-describedby="template-fields"
                onChange={(event) => {
                  form.setFieldValue("body", event.target.value)
                }}
              />
              <FieldDescription id="template-fields">
                {t("templates.fieldsHint")}
              </FieldDescription>
              <ul className="flex flex-wrap gap-1.5">
                {Object.entries(labels.field).map(([key, name]) => (
                  <li key={key}>
                    <Badge
                      variant={
                        template.requiredFields.some((f) => f === key)
                          ? "secondary"
                          : "outline"
                      }
                    >
                      <code>{`{${key}}`}</code> {name}
                    </Badge>
                  </li>
                ))}
              </ul>
              {missing.length > 0 ? (
                <FieldError>
                  {t("templates.missing", {
                    fields: missing.map((f) => `{${f}}`).join(", "),
                  })}
                </FieldError>
              ) : null}
            </Field>
            {save.isError ? (
              <FieldError>{refusal(save.error)}</FieldError>
            ) : null}
          </FieldGroup>
          <Button
            type="submit"
            className="self-start"
            isPending={save.isPending}
            isDisabled={missing.length > 0}
          >
            {t("templates.save")}
          </Button>
        </form.Form>
      </form.AppForm>
      {template.kind === "reminder" ? (
        <SheetFooter>
          <Button
            variant="outline"
            isPending={status.isPending}
            onPress={() => {
              status.mutate({
                id: template.id,
                status: archived ? "active" : "archived",
              })
            }}
          >
            {archived ? t("templates.activate") : t("templates.archive")}
          </Button>
          {status.isError ? (
            <FieldError>{refusal(status.error)}</FieldError>
          ) : null}
        </SheetFooter>
      ) : null}
    </>
  )
}
