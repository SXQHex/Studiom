import { useStore } from "@tanstack/react-form"
import type { PackageTemplate } from "@workspace/contracts/commerce"
import type { Center, Discipline } from "@workspace/contracts/organization"
import {
  packageTemplateName,
  type PackageTemplateRow,
} from "@workspace/contracts/package-templates"
import type { Currency } from "@workspace/contracts/primitives"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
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
import { useSaveTemplate, useSetTemplateStatus } from "../api/templates"
import { useTemplateLabels, useTemplateRefusal } from "./template-labels"

type Kind = PackageTemplate["kind"]
const firstKind: Kind = "standard"

/** Adds a template (`template` null) or writes its next version. */
export function TemplateSheet({
  organizationId,
  template,
  isOpen,
  disciplines,
  centers,
  canFreeze,
  onClose,
}: {
  organizationId: string
  template: PackageTemplateRow | null
  isOpen: boolean
  /** Active disciplines a template can sell. */
  disciplines: readonly Discipline[]
  /** Active centers a template can be sold at. */
  centers: readonly Center[]
  /** The plan offers freezing (ADR-010). */
  canFreeze: boolean
  onClose: () => void
}) {
  const { t } = useTranslation("shell")
  return (
    <Sheet
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      closeLabel={t("close")}
      className="sm:max-w-lg"
    >
      {isOpen ? (
        <TemplateForm
          key={template ? `${template.id}-${template.version}` : "new"}
          organizationId={organizationId}
          template={template}
          disciplines={disciplines}
          centers={centers}
          canFreeze={canFreeze}
          onDone={onClose}
        />
      ) : null}
    </Sheet>
  )
}

/** A whole number typed in a field; empty or broken input reads as null. */
function wholeNumber(text: string): number | null {
  if (!/^\d+$/.test(text.trim())) return null
  return Number(text.trim())
}

function NumberField({
  id,
  label,
  description,
  value,
  invalid,
  error,
  onChange,
}: {
  id: string
  label: string
  description?: string
  value: string
  invalid: boolean
  error: string
  onChange: (value: string) => void
}) {
  return (
    <Field data-invalid={invalid ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        inputMode="numeric"
        value={value}
        autoComplete="off"
        aria-invalid={invalid}
        className="max-w-32 tabular-nums"
        {...(description === undefined
          ? {}
          : { "aria-describedby": `${id}-text` })}
        onChange={(event) => {
          onChange(event.target.value)
        }}
      />
      {description === undefined ? null : (
        <FieldDescription id={`${id}-text`}>{description}</FieldDescription>
      )}
      {invalid ? <FieldError>{error}</FieldError> : null}
    </Field>
  )
}

/** A set of things to tick, such as the disciplines a template sells. */
function ChoiceList({
  id,
  legend,
  description,
  options,
  selected,
  invalid,
  error,
  onChange,
}: {
  id: string
  legend: string
  description?: string
  options: readonly { id: string; label: string }[]
  selected: readonly string[]
  invalid: boolean
  error: string
  onChange: (selected: string[]) => void
}) {
  return (
    <FieldSet data-invalid={invalid ? true : undefined}>
      <FieldLegend variant="label">{legend}</FieldLegend>
      {description === undefined ? null : (
        <FieldDescription>{description}</FieldDescription>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((option) => {
          const key = `${id}-${option.id}`
          return (
            <Field key={option.id} orientation="horizontal">
              <Checkbox
                id={key}
                isSelected={selected.includes(option.id)}
                onChange={(on) => {
                  onChange(
                    on
                      ? [...selected, option.id]
                      : selected.filter((x) => x !== option.id)
                  )
                }}
              />
              <FieldLabel htmlFor={key} className="font-normal">
                {option.label}
              </FieldLabel>
            </Field>
          )
        })}
      </div>
      {invalid ? <FieldError>{error}</FieldError> : null}
    </FieldSet>
  )
}

const noIds: string[] = []

function TemplateForm({
  organizationId,
  template,
  disciplines,
  centers,
  canFreeze,
  onDone,
}: {
  organizationId: string
  template: PackageTemplateRow | null
  disciplines: readonly Discipline[]
  centers: readonly Center[]
  canFreeze: boolean
  onDone: () => void
}) {
  const { t, i18n } = useTranslation("packages")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const labels = useTemplateLabels()
  const refusal = useTemplateRefusal()
  const save = useSaveTemplate()
  const [tried, setTried] = useState(false)
  const form = useAppForm({
    defaultValues: {
      name: template?.name ?? "",
      kind: template?.kind ?? firstKind,
      disciplineIds: template?.disciplineIds ?? noIds,
      unlimited: template?.credits.kind === "unlimited",
      count:
        template?.credits.kind === "limited"
          ? String(template.credits.count)
          : "8",
      validity: String(template?.validityDays ?? 30),
      freeze: String(template?.freezeDays ?? 0),
      cancel: String(template?.cancelHours ?? 4),
      makeup: template?.makeup.allowed === true,
      makeupMax:
        template?.makeup.allowed === true ? String(template.makeup.max) : "1",
      centerIds:
        template?.centerIds ??
        (centers.length === 1 ? [centers[0]?.id ?? ""] : noIds),
      price: template ? String(template.suggestedPrice.amountMinor / 100) : "",
    },
    onSubmit: () => {
      setTried(true)
      if (
        !Object.values(valid).every(Boolean) ||
        currency === undefined ||
        priceValue === null ||
        validityValue === null ||
        freezeValue === null ||
        cancelValue === null
      )
        return
      save.mutate(
        {
          organizationId,
          ...(template ? { id: template.id } : {}),
          name,
          kind,
          disciplineIds,
          credits:
            unlimited || countValue === null
              ? { kind: "unlimited" }
              : { kind: "limited", count: countValue },
          validityDays: validityValue,
          freezeDays: freezeValue,
          cancelHours: cancelValue,
          centerIds,
          suggestedPrice: { amountMinor: priceValue * 100, currency },
          makeup:
            makeup && makeupValue !== null
              ? { allowed: true, max: makeupValue }
              : { allowed: false },
        },
        { onSuccess: onDone }
      )
    },
  })
  const name = useStore(form.store, (state) => state.values.name)
  const kind = useStore(form.store, (state) => state.values.kind)
  const disciplineIds = useStore(
    form.store,
    (state) => state.values.disciplineIds
  )
  const unlimited = useStore(form.store, (state) => state.values.unlimited)
  const count = useStore(form.store, (state) => state.values.count)
  const validity = useStore(form.store, (state) => state.values.validity)
  const freeze = useStore(form.store, (state) => state.values.freeze)
  const cancel = useStore(form.store, (state) => state.values.cancel)
  const makeup = useStore(form.store, (state) => state.values.makeup)
  const makeupMax = useStore(form.store, (state) => state.values.makeupMax)
  const centerIds = useStore(form.store, (state) => state.values.centerIds)
  const price = useStore(form.store, (state) => state.values.price)

  // A price is in the currency the chosen centers sell in; they must agree.
  const currencies = new Set<Currency>(
    centers.filter((c) => centerIds.includes(c.id)).map((c) => c.currency)
  )
  const [currency] = [...currencies]
  const mixed = currencies.size > 1
  const priceShown = currency ?? template?.suggestedPrice.currency ?? "TRY"

  const nameValid = packageTemplateName.safeParse(name).success
  const countValue = wholeNumber(count)
  const validityValue = wholeNumber(validity)
  const freezeValue = canFreeze ? wholeNumber(freeze) : 0
  const cancelValue = wholeNumber(cancel)
  const makeupValue = wholeNumber(makeupMax)
  const priceValue = wholeNumber(price)
  const valid = {
    name: nameValid,
    disciplines: disciplineIds.length > 0,
    count: unlimited || (countValue !== null && countValue > 0),
    validity: validityValue !== null && validityValue > 0,
    freeze: freezeValue !== null,
    cancel: cancelValue !== null,
    makeup: !makeup || (makeupValue !== null && makeupValue > 0),
    centers: centerIds.length > 0 && !mixed,
    price: priceValue !== null && priceValue > 0,
  }
  const show = (key: keyof typeof valid) => tried && !valid[key]
  const sold = template?.activeRights ?? 0

  return (
    <>
      <SheetHeader>
        <SheetTitle>{template ? template.name : t("add")}</SheetTitle>
        <SheetDescription>
          {template
            ? t("sheetVersion", { version: template.version })
            : t("sheetText")}
        </SheetDescription>
      </SheetHeader>
      <form.AppForm>
        <form.Form className="gap-6 px-4" id="template-form">
          <FieldGroup>
            {template ? (
              <p
                className="rounded-md border bg-muted/50 p-3 text-sm"
                role="note"
              >
                {sold > 0
                  ? t("versionNote", { count: sold, version: template.version })
                  : t("versionNoteNone")}
              </p>
            ) : null}
            <Field data-invalid={show("name") ? true : undefined}>
              <FieldLabel htmlFor="template-name">
                {t("columns.name")}
              </FieldLabel>
              <Input
                id="template-name"
                value={name}
                autoComplete="off"
                aria-invalid={show("name")}
                onChange={(event) => {
                  form.setFieldValue("name", event.target.value)
                }}
              />
              {show("name") ? (
                <FieldError>{t("invalid.name")}</FieldError>
              ) : null}
            </Field>
            <Field>
              <Label id="template-kind" className="text-sm font-medium">
                {t("kindLabel")}
              </Label>
              <ToggleGroup
                aria-labelledby="template-kind"
                aria-describedby="template-kind-text"
                variant="outline"
                size="sm"
                selectionMode="single"
                disallowEmptySelection
                selectedKeys={[kind]}
                onSelectionChange={(keys) => {
                  const next = (["standard", "course", "trial"] as const).find(
                    (k) => keys.has(k)
                  )
                  if (next) form.setFieldValue("kind", next)
                }}
                className="flex-wrap"
              >
                <ToggleGroupItem id="standard">
                  {labels.kind.standard}
                </ToggleGroupItem>
                <ToggleGroupItem id="course">
                  {labels.kind.course}
                </ToggleGroupItem>
                <ToggleGroupItem id="trial">
                  {labels.kind.trial}
                </ToggleGroupItem>
              </ToggleGroup>
              <FieldDescription id="template-kind-text">
                {labels.kindText[kind]}
              </FieldDescription>
            </Field>
            <ChoiceList
              id="template-discipline"
              legend={t("columns.disciplines")}
              options={disciplines.map((d) => ({ id: d.id, label: d.name }))}
              selected={disciplineIds}
              invalid={show("disciplines")}
              error={t("invalid.disciplines")}
              onChange={(value) => {
                form.setFieldValue("disciplineIds", value)
              }}
            />
            <FieldSet>
              <FieldLegend variant="label">{t("columns.rights")}</FieldLegend>
              <ToggleGroup
                aria-label={t("columns.rights")}
                variant="outline"
                size="sm"
                selectionMode="single"
                disallowEmptySelection
                selectedKeys={[unlimited ? "unlimited" : "limited"]}
                onSelectionChange={(keys) => {
                  form.setFieldValue("unlimited", keys.has("unlimited"))
                }}
              >
                <ToggleGroupItem id="limited">
                  {t("credits.count")}
                </ToggleGroupItem>
                <ToggleGroupItem id="unlimited">
                  {t("credits.unlimited")}
                </ToggleGroupItem>
              </ToggleGroup>
              {unlimited ? null : (
                <NumberField
                  id="template-count"
                  label={t("countLabel")}
                  value={count}
                  invalid={show("count")}
                  error={t("invalid.positive")}
                  onChange={(value) => {
                    form.setFieldValue("count", value)
                  }}
                />
              )}
              <NumberField
                id="template-validity"
                label={t("validityLabel")}
                description={t("validityText")}
                value={validity}
                invalid={show("validity")}
                error={t("invalid.positive")}
                onChange={(value) => {
                  form.setFieldValue("validity", value)
                }}
              />
            </FieldSet>
            <FieldSet>
              <FieldLegend variant="label">{t("rulesTitle")}</FieldLegend>
              {canFreeze ? (
                <NumberField
                  id="template-freeze"
                  label={t("freezeLabel")}
                  description={t("freezeText")}
                  value={freeze}
                  invalid={show("freeze")}
                  error={t("invalid.whole")}
                  onChange={(value) => {
                    form.setFieldValue("freeze", value)
                  }}
                />
              ) : null}
              <NumberField
                id="template-cancel"
                label={t("cancelLabel")}
                description={t("cancelText")}
                value={cancel}
                invalid={show("cancel")}
                error={t("invalid.whole")}
                onChange={(value) => {
                  form.setFieldValue("cancel", value)
                }}
              />
              <Field>
                <Label id="template-makeup" className="text-sm font-medium">
                  {t("makeupLabel")}
                </Label>
                <ToggleGroup
                  aria-labelledby="template-makeup"
                  variant="outline"
                  size="sm"
                  selectionMode="single"
                  disallowEmptySelection
                  selectedKeys={[makeup ? "yes" : "no"]}
                  onSelectionChange={(keys) => {
                    form.setFieldValue("makeup", keys.has("yes"))
                  }}
                >
                  <ToggleGroupItem id="no">{t("makeup.no")}</ToggleGroupItem>
                  <ToggleGroupItem id="yes">{t("makeup.yes")}</ToggleGroupItem>
                </ToggleGroup>
              </Field>
              {makeup ? (
                <NumberField
                  id="template-makeup-max"
                  label={t("makeupMaxLabel")}
                  description={t("makeupText")}
                  value={makeupMax}
                  invalid={show("makeup")}
                  error={t("invalid.positive")}
                  onChange={(value) => {
                    form.setFieldValue("makeupMax", value)
                  }}
                />
              ) : null}
            </FieldSet>
            <ChoiceList
              id="template-center"
              legend={t("columns.centers")}
              description={t("centersText")}
              options={centers.map((c) => ({
                id: c.id,
                label: `${c.name} · ${c.currency}`,
              }))}
              selected={centerIds}
              invalid={show("centers")}
              error={mixed ? t("invalid.currency") : t("invalid.centers")}
              onChange={(value) => {
                form.setFieldValue("centerIds", value)
              }}
            />
            <NumberField
              id="template-price"
              label={t("priceLabel", {
                currency:
                  new Intl.NumberFormat(locale, {
                    style: "currency",
                    currency: priceShown,
                  })
                    .formatToParts(0)
                    .find((p) => p.type === "currency")?.value ?? priceShown,
              })}
              description={t("priceText")}
              value={price}
              invalid={show("price")}
              error={t("invalid.positive")}
              onChange={(value) => {
                form.setFieldValue("price", value)
              }}
            />
            {save.isError ? (
              <FieldError>{refusal(save.error)}</FieldError>
            ) : null}
          </FieldGroup>
          <Button
            type="submit"
            className="self-start"
            isPending={save.isPending}
          >
            {template ? t("save") : t("add")}
          </Button>
        </form.Form>
      </form.AppForm>
      {template ? (
        <SheetFooter className="flex-row flex-wrap gap-2">
          <ArchiveTemplate template={template} onDone={onDone} />
        </SheetFooter>
      ) : null}
    </>
  )
}

function ArchiveTemplate({
  template,
  onDone,
}: {
  template: PackageTemplateRow
  onDone: () => void
}) {
  const { t } = useTranslation("packages")
  const refusal = useTemplateRefusal()
  const status = useSetTemplateStatus()
  const archived = template.status === "archived"
  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="outline"
        isPending={status.isPending}
        onPress={() => {
          status.mutate(
            { id: template.id, status: archived ? "active" : "archived" },
            { onSuccess: onDone }
          )
        }}
      >
        {archived ? t("restore") : t("archive")}
      </Button>
      <p className="text-sm text-muted-foreground">
        {archived ? t("restoreText") : t("archiveText")}
      </p>
      {status.isError ? <FieldError>{refusal(status.error)}</FieldError> : null}
    </div>
  )
}
