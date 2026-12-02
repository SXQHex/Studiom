import { useStore } from "@tanstack/react-form"
import type { MemberDocument } from "@workspace/contracts/organization-admin"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Status } from "@workspace/ui/components/status"
import { Badge } from "@workspace/ui/components/badge"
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
import { formatDay } from "@/lib/intl"

import {
  useCreateDocument,
  usePublishDocument,
  useSaveDocumentDraft,
} from "../api/queries"
import { CheckboxRow, OptionSelect } from "./fields"
import { useDefinitionLabels, useRefusal } from "./labels"

const minText = 20

/** The member documents; choosing one opens its text and versions. */
export function DocumentTable({
  documents,
  label,
  onOpen,
}: {
  documents: readonly MemberDocument[]
  label: string
  onOpen: (id: string) => void
}) {
  const { t, i18n } = useTranslation("organization")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const labels = useDefinitionLabels()
  return (
    <Table
      aria-label={label}
      className="min-w-[44rem]"
      onRowAction={(key) => {
        onOpen(String(key))
      }}
    >
      <TableHeader>
        <TableHead isRowHeader>{t("documents.columns.title")}</TableHead>
        <TableHead>{t("documents.columns.kind")}</TableHead>
        <TableHead>{t("documents.columns.version")}</TableHead>
        <TableHead>{t("documents.columns.acceptance")}</TableHead>
      </TableHeader>
      <TableBody
        items={documents}
        renderEmptyState={() => (
          <StateView
            kind="empty"
            title={t("documents.empty")}
            description={t("documents.emptyText")}
          />
        )}
      >
        {(doc) => {
          const live = doc.versions[0]
          return (
            <TableRow id={doc.id}>
              <TableCell>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{doc.title}</span>
                  {doc.draft === null ? null : (
                    <Badge variant="outline">{t("documents.hasDraft")}</Badge>
                  )}
                </div>
              </TableCell>
              <TableCell>{labels.documentKind[doc.kind]}</TableCell>
              <TableCell className="tabular-nums">
                {live
                  ? t("documents.versionLine", {
                      version: live.version,
                      date: formatDay(live.publishedAt, locale),
                    })
                  : t("documents.unpublished")}
              </TableCell>
              <TableCell>
                {doc.requiresAcceptance
                  ? live
                    ? t("documents.accepted", { count: live.acceptances })
                    : t("documents.needsAcceptance")
                  : t("documents.infoOnly")}
              </TableCell>
            </TableRow>
          )
        }}
      </TableBody>
    </Table>
  )
}

/** One document: its live text, the draft of the next version and the history. */
export function DocumentSheet({
  document,
  onClose,
}: {
  document: MemberDocument | undefined
  onClose: () => void
}) {
  const { t } = useTranslation(["organization", "shell"])
  return (
    <Sheet
      isOpen={document !== undefined}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      closeLabel={t("shell:close")}
      className="sm:max-w-xl"
    >
      {document ? (
        <DocumentDetails key={document.id} document={document} />
      ) : null}
    </Sheet>
  )
}

function DocumentDetails({ document }: { document: MemberDocument }) {
  const { t, i18n } = useTranslation("organization")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const labels = useDefinitionLabels()
  const refusal = useRefusal()
  const save = useSaveDocumentDraft()
  const live = document.versions[0]
  const form = useAppForm({
    defaultValues: {
      text: document.draft ?? live?.body ?? "",
    },
    onSubmit: () => {
      if (short) return
      setSaved(false)
      save.mutate(
        { id: document.id, draft: text.trim() },
        {
          onSuccess: () => {
            setSaved(true)
          },
        }
      )
    },
  })
  const text = useStore(form.store, (state) => state.values.text)
  const [saved, setSaved] = useState(false)
  const changed = text.trim() !== (document.draft ?? live?.body ?? "")
  const short = text.trim().length < minText

  return (
    <>
      <SheetHeader>
        <SheetTitle>{document.title}</SheetTitle>
        <SheetDescription>
          {labels.documentKind[document.kind]} ·{" "}
          {document.requiresAcceptance
            ? t("documents.needsAcceptance")
            : t("documents.infoOnly")}
        </SheetDescription>
      </SheetHeader>
      <div className="flex flex-col gap-6 px-4">
        <form.AppForm>
          <form.Form className="gap-3">
            <FieldGroup>
              <Field data-invalid={short ? true : undefined}>
                <FieldLabel htmlFor="document-text">
                  {document.draft === null
                    ? t("documents.text")
                    : t("documents.draftText")}
                </FieldLabel>
                <Textarea
                  id="document-text"
                  rows={8}
                  value={text}
                  aria-invalid={short}
                  onChange={(event) => {
                    setSaved(false)
                    form.setFieldValue("text", event.target.value)
                  }}
                />
                <FieldDescription>{t("documents.draftHint")}</FieldDescription>
                {short ? (
                  <FieldError>
                    {t("documents.tooShort", { min: minText })}
                  </FieldError>
                ) : null}
              </Field>
              {save.isError ? (
                <FieldError>{refusal(save.error)}</FieldError>
              ) : null}
            </FieldGroup>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                variant="outline"
                isPending={save.isPending}
                isDisabled={!changed || short}
              >
                {t("documents.saveDraft")}
              </Button>
              <Status className="text-sm text-muted-foreground">
                {saved ? t("documents.draftSaved") : null}
              </Status>
            </div>
          </form.Form>
        </form.AppForm>
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">{t("documents.history")}</h3>
          {document.versions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("documents.unpublished")}
            </p>
          ) : (
            <ol className="flex flex-col divide-y text-sm">
              {document.versions.map((v) => (
                <li key={v.version} className="flex flex-col gap-0.5 py-2">
                  <span className="font-medium tabular-nums">
                    {t("documents.versionLine", {
                      version: v.version,
                      date: formatDay(v.publishedAt, locale),
                    })}
                    {v === live ? ` · ${t("documents.live")}` : ""}
                  </span>
                  <span className="text-muted-foreground">
                    {v.note || t("documents.noNote")} ·{" "}
                    {t("documents.by", { name: v.publishedByName })}
                  </span>
                  {document.requiresAcceptance ? (
                    <span className="text-muted-foreground tabular-nums">
                      {t("documents.accepted", { count: v.acceptances })}
                    </span>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
      <SheetFooter>
        <PublishDocument document={document} isBlocked={changed} />
      </SheetFooter>
    </>
  )
}

function PublishDocument({
  document,
  isBlocked,
}: {
  document: MemberDocument
  /** Unsaved edits: they are saved before they can be published. */
  isBlocked: boolean
}) {
  const { t } = useTranslation(["organization", "shell"])
  const refusal = useRefusal()
  const publish = usePublishDocument()
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState("")
  const next = (document.versions[0]?.version ?? 0) + 1
  return (
    <div className="flex flex-col gap-2">
      <DialogTrigger
        isOpen={open}
        onOpenChange={(value) => {
          setOpen(value)
          if (!value) publish.reset()
        }}
      >
        <Button isDisabled={document.draft === null || isBlocked}>
          {t("documents.publish", { version: next })}
        </Button>
        <Dialog closeLabel={t("shell:close")} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {t("documents.publishTitle", {
                title: document.title,
                version: next,
              })}
            </DialogTitle>
            <DialogDescription>
              {document.requiresAcceptance
                ? t("documents.publishAcceptText")
                : t("documents.publishInfoText")}
            </DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="document-note">
              {t("documents.note")}
            </FieldLabel>
            <Input
              id="document-note"
              value={note}
              maxLength={200}
              onChange={(event) => {
                setNote(event.target.value)
              }}
            />
          </Field>
          {publish.isError ? (
            <FieldError>{refusal(publish.error)}</FieldError>
          ) : null}
          <DialogFooter closeLabel={t("documents.cancel")}>
            <Button
              isPending={publish.isPending}
              onPress={() => {
                publish.mutate(
                  { id: document.id, note: note.trim() },
                  {
                    onSuccess: () => {
                      setOpen(false)
                      setNote("")
                    },
                  }
                )
              }}
            >
              {t("documents.publishConfirm")}
            </Button>
          </DialogFooter>
        </Dialog>
      </DialogTrigger>
      {isBlocked ? (
        <p className="text-sm text-muted-foreground">
          {t("documents.saveFirst")}
        </p>
      ) : null}
    </div>
  )
}

/** A new document; it starts as a draft and reaches members once published. */
export function NewDocument({ organizationId }: { organizationId: string }) {
  const { t } = useTranslation(["organization", "shell"])
  const labels = useDefinitionLabels()
  const refusal = useRefusal()
  const create = useCreateDocument()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [kind, setKind] = useState<MemberDocument["kind"]>("rules")
  const [accept, setAccept] = useState(false)
  const [text, setText] = useState("")
  const valid = title.trim().length >= 3 && text.trim().length >= minText

  return (
    <DialogTrigger
      isOpen={open}
      onOpenChange={(value) => {
        setOpen(value)
        if (!value) create.reset()
      }}
    >
      <Button>{t("documents.add")}</Button>
      <Dialog closeLabel={t("shell:close")} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("documents.add")}</DialogTitle>
          <DialogDescription>{t("documents.addText")}</DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="new-document-title">
              {t("documents.columns.title")}
            </FieldLabel>
            <Input
              id="new-document-title"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
              }}
            />
          </Field>
          <OptionSelect
            label={t("documents.columns.kind")}
            value={kind}
            options={(["contract", "privacy", "health", "rules"] as const).map(
              (k) => ({ id: k, label: labels.documentKind[k] })
            )}
            onChange={setKind}
          />
          <CheckboxRow
            id="new-document-accept"
            label={t("documents.requireAcceptance")}
            description={t("documents.requireAcceptanceText")}
            isSelected={accept}
            onChange={setAccept}
          />
          <Field>
            <FieldLabel htmlFor="new-document-text">
              {t("documents.text")}
            </FieldLabel>
            <Textarea
              id="new-document-text"
              rows={6}
              value={text}
              onChange={(event) => {
                setText(event.target.value)
              }}
            />
            <FieldDescription>
              {t("documents.tooShort", { min: minText })}
            </FieldDescription>
          </Field>
          {create.isError ? (
            <FieldError>{refusal(create.error)}</FieldError>
          ) : null}
        </FieldGroup>
        <DialogFooter closeLabel={t("documents.cancel")}>
          <Button
            isPending={create.isPending}
            isDisabled={!valid}
            onPress={() => {
              create.mutate(
                {
                  organizationId,
                  title: title.trim(),
                  kind,
                  requiresAcceptance: accept,
                  draft: text.trim(),
                },
                {
                  onSuccess: () => {
                    setOpen(false)
                    setTitle("")
                    setText("")
                    setAccept(false)
                  },
                }
              )
            }}
          >
            {t("documents.create")}
          </Button>
        </DialogFooter>
      </Dialog>
    </DialogTrigger>
  )
}
