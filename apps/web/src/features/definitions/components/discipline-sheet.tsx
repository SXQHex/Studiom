import { useStore } from "@tanstack/react-form"
import type { Discipline } from "@workspace/contracts/organization"
import {
  disciplineName,
  type DisciplineRow,
} from "@workspace/contracts/organization-admin"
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
  FieldSet,
  FieldLegend,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  Sheet,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { Label } from "@workspace/ui/components/label"

import { useAppForm } from "@/components/forms/app-form"
import { ApiRequestError } from "@/lib/api/client"

import {
  useDeleteDiscipline,
  useSaveDiscipline,
  useSetDisciplineStatus,
} from "../api/queries"
import { CheckboxRow } from "./fields"
import { useDefinitionLabels, useRefusal } from "./labels"

type Kind = Discipline["kind"]
const firstKind: Kind = "dance"
type Defaults = Discipline["defaults"]

/** What a kind suggests for new sessions: pairs for dance, a station for pilates. */
function suggestedDefaults(kind: Kind): Defaults {
  return {
    enrollment: "session",
    roleBalance: kind === "dance",
    seatSelection: kind === "pilates",
  }
}

/** Adds a discipline (`discipline` null) or edits one; `open` says whether the panel shows. */
export function DisciplineSheet({
  organizationId,
  discipline,
  isOpen,
  onClose,
  onLimit,
}: {
  organizationId: string
  discipline: DisciplineRow | null
  isOpen: boolean
  onClose: () => void
  /** The plan's discipline limit refused the change. */
  onLimit: () => void
}) {
  const { t } = useTranslation(["organization", "shell"])
  return (
    <Sheet
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      closeLabel={t("shell:close")}
      className="sm:max-w-md"
    >
      {isOpen ? (
        <DisciplineForm
          key={discipline?.id ?? "new"}
          organizationId={organizationId}
          discipline={discipline}
          onDone={onClose}
          onLimit={onLimit}
        />
      ) : null}
    </Sheet>
  )
}

function DisciplineForm({
  organizationId,
  discipline,
  onDone,
  onLimit,
}: {
  organizationId: string
  discipline: DisciplineRow | null
  onDone: () => void
  onLimit: () => void
}) {
  const { t } = useTranslation("organization")
  const labels = useDefinitionLabels()
  const refusal = useRefusal()
  const save = useSaveDiscipline()
  const form = useAppForm({
    defaultValues: {
      name: discipline?.name ?? "",
      kind: discipline?.kind ?? firstKind,
      defaults: discipline?.defaults ?? suggestedDefaults("dance"),
    },
    onSubmit: () => {
      setTried(true)
      if (!nameValid) return
      save.mutate(
        {
          organizationId,
          ...(discipline ? { id: discipline.id } : {}),
          name,
          kind,
          defaults,
        },
        {
          onSuccess: onDone,
          onError: (error) => {
            if (
              error instanceof ApiRequestError &&
              error.reason === "plan_limit"
            )
              onLimit()
          },
        }
      )
    },
  })
  const name = useStore(form.store, (state) => state.values.name)
  const kind = useStore(form.store, (state) => state.values.kind)
  const defaults = useStore(form.store, (state) => state.values.defaults)
  const [tried, setTried] = useState(false)
  const nameValid = disciplineName.safeParse(name).success
  const archived = discipline?.status === "archived"

  return (
    <>
      <SheetHeader>
        <SheetTitle>
          {discipline ? discipline.name : t("disciplines.add")}
        </SheetTitle>
        <SheetDescription>{t("disciplines.sheetText")}</SheetDescription>
      </SheetHeader>
      <form.AppForm>
        <form.Form className="gap-6 px-4" id="discipline-form">
          <FieldGroup>
            <Field data-invalid={tried && !nameValid ? true : undefined}>
              <FieldLabel htmlFor="discipline-name">
                {t("disciplines.columns.name")}
              </FieldLabel>
              <Input
                id="discipline-name"
                value={name}
                autoComplete="off"
                aria-invalid={tried && !nameValid}
                onChange={(event) => {
                  form.setFieldValue("name", event.target.value)
                }}
              />
              {tried && !nameValid ? (
                <FieldError>{t("disciplines.nameInvalid")}</FieldError>
              ) : null}
            </Field>
            <Field>
              <Label id="discipline-kind" className="text-sm font-medium">
                {t("disciplines.columns.kind")}
              </Label>
              <ToggleGroup
                aria-labelledby="discipline-kind"
                variant="outline"
                size="sm"
                selectionMode="single"
                disallowEmptySelection
                selectedKeys={[kind]}
                onSelectionChange={(keys) => {
                  const next = (["dance", "yoga", "pilates"] as const).find(
                    (k) => keys.has(k)
                  )
                  if (!next) return
                  form.setFieldValue("kind", next)
                  // A new discipline follows its kind; an existing one keeps its choices.
                  if (!discipline)
                    form.setFieldValue("defaults", suggestedDefaults(next))
                }}
              >
                <ToggleGroupItem id="dance">
                  {labels.kind.dance}
                </ToggleGroupItem>
                <ToggleGroupItem id="yoga">{labels.kind.yoga}</ToggleGroupItem>
                <ToggleGroupItem id="pilates">
                  {labels.kind.pilates}
                </ToggleGroupItem>
              </ToggleGroup>
            </Field>
            <FieldSet>
              <FieldLegend variant="label">
                {t("disciplines.defaultsTitle")}
              </FieldLegend>
              <FieldDescription>
                {t("disciplines.defaultsText")}
              </FieldDescription>
              <Field>
                <Label id="discipline-enrollment" className="text-sm">
                  {t("disciplines.enrollmentLabel")}
                </Label>
                <ToggleGroup
                  aria-labelledby="discipline-enrollment"
                  variant="outline"
                  size="sm"
                  selectionMode="single"
                  disallowEmptySelection
                  selectedKeys={[defaults.enrollment]}
                  onSelectionChange={(keys) => {
                    const next = (["session", "series"] as const).find((k) =>
                      keys.has(k)
                    )
                    if (next)
                      form.setFieldValue("defaults", {
                        ...defaults,
                        enrollment: next,
                      })
                  }}
                >
                  <ToggleGroupItem id="session">
                    {labels.enrollment.session}
                  </ToggleGroupItem>
                  <ToggleGroupItem id="series">
                    {labels.enrollment.series}
                  </ToggleGroupItem>
                </ToggleGroup>
              </Field>
              <CheckboxRow
                id="discipline-roles"
                label={t("disciplines.roleBalance")}
                description={t("disciplines.roleBalanceText")}
                isSelected={defaults.roleBalance}
                onChange={(on) => {
                  form.setFieldValue("defaults", {
                    ...defaults,
                    roleBalance: on,
                  })
                }}
              />
              <CheckboxRow
                id="discipline-seats"
                label={t("disciplines.seatSelection")}
                description={t("disciplines.seatSelectionText")}
                isSelected={defaults.seatSelection}
                onChange={(on) => {
                  form.setFieldValue("defaults", {
                    ...defaults,
                    seatSelection: on,
                  })
                }}
              />
            </FieldSet>
            {save.isError ? (
              <FieldError>{refusal(save.error)}</FieldError>
            ) : null}
          </FieldGroup>
          <Button
            type="submit"
            className="self-start"
            isPending={save.isPending}
            isDisabled={archived}
          >
            {discipline ? t("disciplines.save") : t("disciplines.add")}
          </Button>
        </form.Form>
      </form.AppForm>
      {discipline ? (
        <SheetFooter className="flex-row flex-wrap gap-2">
          <ArchiveDiscipline discipline={discipline} onLimit={onLimit} />
          <DeleteDiscipline discipline={discipline} onDeleted={onDone} />
        </SheetFooter>
      ) : null}
    </>
  )
}

function ArchiveDiscipline({
  discipline,
  onLimit,
}: {
  discipline: DisciplineRow
  onLimit: () => void
}) {
  const { t } = useTranslation("organization")
  const refusal = useRefusal()
  const status = useSetDisciplineStatus()
  const archived = discipline.status === "archived"
  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="outline"
        isPending={status.isPending}
        onPress={() => {
          status.mutate(
            { id: discipline.id, status: archived ? "active" : "archived" },
            {
              onError: (error) => {
                if (
                  error instanceof ApiRequestError &&
                  error.reason === "plan_limit"
                )
                  onLimit()
              },
            }
          )
        }}
      >
        {archived ? t("disciplines.restore") : t("disciplines.archive")}
      </Button>
      {status.isError ? <FieldError>{refusal(status.error)}</FieldError> : null}
    </div>
  )
}

function DeleteDiscipline({
  discipline,
  onDeleted,
}: {
  discipline: DisciplineRow
  onDeleted: () => void
}) {
  const { t } = useTranslation(["organization", "shell"])
  const refusal = useRefusal()
  const [open, setOpen] = useState(false)
  const remove = useDeleteDiscipline()
  return (
    <DialogTrigger
      isOpen={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) remove.reset()
      }}
    >
      <Button variant="destructive">{t("disciplines.delete")}</Button>
      <Dialog closeLabel={t("shell:close")} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("disciplines.deleteTitle")}</DialogTitle>
          <DialogDescription>
            {t("disciplines.deleteText", { name: discipline.name })}
          </DialogDescription>
        </DialogHeader>
        {remove.isError ? (
          <FieldError>{refusal(remove.error)}</FieldError>
        ) : null}
        <DialogFooter closeLabel={t("disciplines.cancel")}>
          <Button
            variant="destructive"
            isPending={remove.isPending}
            onPress={() => {
              remove.mutate(
                { id: discipline.id },
                {
                  onSuccess: () => {
                    setOpen(false)
                    onDeleted()
                  },
                }
              )
            }}
          >
            {t("disciplines.delete")}
          </Button>
        </DialogFooter>
      </Dialog>
    </DialogTrigger>
  )
}
