import { useStore } from "@tanstack/react-form"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { Discipline } from "@workspace/contracts/organization"
import {
  disciplineSave,
  type OrganizationOverview,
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
} from "@workspace/ui/components/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { Label } from "@workspace/ui/components/label"

import { useAppForm } from "@/components/forms/app-form"
import { callOperation } from "@/lib/api/client"

import { profileQuery, useCompleteSetup, useSaveProfile } from "../api/admin"
import { useRefusal } from "./labels"

type Step = "profile" | "discipline" | "finish"

/**
 * The owner's setup wizard (ADR-004): introduce the organization, add the
 * first discipline, finish. Closing it keeps "Kurulumu tamamla" on the overview
 * until setup is finished. Every step saves at once, so nothing is lost.
 */
export function SetupWizard({
  overview,
  isOpen,
  onOpenChange,
}: {
  overview: OrganizationOverview
  isOpen: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { t } = useTranslation(["organization", "shell"])
  const disciplinesDone =
    overview.steps.find((s) => s.key === "disciplines")?.done ?? false
  const [step, setStep] = useState<Step>("profile")
  const order: Step[] = ["profile", "discipline", "finish"]
  const index = order.indexOf(step) + 1

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      closeLabel={t("shell:close")}
      className="sm:max-w-lg"
    >
      <DialogHeader>
        <p className="text-sm text-muted-foreground tabular-nums">
          {t("wizard.stepOf", { step: index, total: order.length })}
        </p>
        <DialogTitle>
          {step === "profile"
            ? t("wizard.profileTitle")
            : step === "discipline"
              ? t("wizard.disciplineTitle")
              : t("wizard.finishTitle")}
        </DialogTitle>
        <DialogDescription>
          {step === "profile"
            ? t("wizard.profileText")
            : step === "discipline"
              ? t("wizard.disciplineText")
              : t("wizard.finishText")}
        </DialogDescription>
      </DialogHeader>
      {step === "profile" ? (
        <ProfileStep
          organizationId={overview.organizationId}
          onNext={() => {
            setStep(disciplinesDone ? "finish" : "discipline")
          }}
        />
      ) : step === "discipline" ? (
        <DisciplineStep
          organizationId={overview.organizationId}
          onNext={() => {
            setStep("finish")
          }}
        />
      ) : (
        <FinishStep
          overview={overview}
          onDone={() => {
            onOpenChange(false)
          }}
        />
      )}
    </Dialog>
  )
}

const unset: string | null = null

function ProfileStep({
  organizationId,
  onNext,
}: {
  organizationId: string
  onNext: () => void
}) {
  const { t } = useTranslation("organization")
  const refusal = useRefusal()
  const profile = useQuery(profileQuery(organizationId))
  const save = useSaveProfile()
  const form = useAppForm({
    defaultValues: {
      phone: unset,
      about: unset,
    },
    onSubmit: () => {
      if (!current || !valid) return
      const { updatedAt: _a, updatedByName: _b, ...rest } = current
      const { consentVersion: _c, ...publicPage } = rest.publicPage
      save.mutate(
        {
          ...rest,
          publicPage,
          phone: phoneValue.trim(),
          about: aboutValue.trim(),
        },
        { onSuccess: onNext }
      )
    },
  })
  const phone = useStore(form.store, (state) => state.values.phone)
  const about = useStore(form.store, (state) => state.values.about)
  const current = profile.data
  if (!current) return null
  const phoneValue = phone ?? current.phone
  const aboutValue = about ?? current.about
  const valid = phoneValue.trim().length >= 7 && aboutValue.trim().length >= 10

  return (
    <form.AppForm>
      <form.Form className="gap-6">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="wizard-phone">{t("profile.phone")}</FieldLabel>
            <Input
              id="wizard-phone"
              type="tel"
              inputMode="tel"
              value={phoneValue}
              onChange={(event) => {
                form.setFieldValue("phone", event.target.value)
              }}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="wizard-about">{t("profile.about")}</FieldLabel>
            <Textarea
              id="wizard-about"
              rows={3}
              value={aboutValue}
              onChange={(event) => {
                form.setFieldValue("about", event.target.value)
              }}
            />
            <FieldDescription>{t("wizard.aboutHint")}</FieldDescription>
          </Field>
          {save.isError ? <FieldError>{refusal(save.error)}</FieldError> : null}
        </FieldGroup>
        <DialogFooter>
          <Button type="submit" isPending={save.isPending} isDisabled={!valid}>
            {t("wizard.next")}
          </Button>
        </DialogFooter>
      </form.Form>
    </form.AppForm>
  )
}

const firstKind: Discipline["kind"] = "pilates"

function DisciplineStep({
  organizationId,
  onNext,
}: {
  organizationId: string
  onNext: () => void
}) {
  const { t } = useTranslation("organization")
  const queryClient = useQueryClient()
  const form = useAppForm({
    defaultValues: {
      name: "",
      kind: firstKind,
    },
    onSubmit: () => {
      if (valid) save.mutate(undefined, { onSuccess: onNext })
    },
  })
  const name = useStore(form.store, (state) => state.values.name)
  const kind = useStore(form.store, (state) => state.values.kind)
  const save = useMutation({
    mutationFn: () =>
      callOperation(disciplineSave, {
        organizationId,
        name: name.trim(),
        kind,
        defaults: {
          enrollment: "session",
          roleBalance: kind === "dance",
          seatSelection: kind === "pilates",
        },
      }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["organizationAdmin"] }),
        queryClient.invalidateQueries({ queryKey: ["definitions"] }),
      ]),
  })
  const valid = name.trim().length >= 2

  return (
    <form.AppForm>
      <form.Form className="gap-6">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="wizard-discipline">
              {t("wizard.disciplineName")}
            </FieldLabel>
            <Input
              id="wizard-discipline"
              value={name}
              placeholder={t("wizard.disciplinePlaceholder")}
              onChange={(event) => {
                form.setFieldValue("name", event.target.value)
              }}
            />
          </Field>
          <Field>
            <Label id="wizard-kind" className="text-sm font-medium">
              {t("wizard.disciplineKind")}
            </Label>
            <ToggleGroup
              aria-labelledby="wizard-kind"
              variant="outline"
              size="sm"
              selectionMode="single"
              disallowEmptySelection
              selectedKeys={[kind]}
              onSelectionChange={(keys) => {
                const next = (["dance", "yoga", "pilates"] as const).find((k) =>
                  keys.has(k)
                )
                if (next) form.setFieldValue("kind", next)
              }}
            >
              <ToggleGroupItem id="dance">
                {t("disciplines.kind.dance")}
              </ToggleGroupItem>
              <ToggleGroupItem id="yoga">
                {t("disciplines.kind.yoga")}
              </ToggleGroupItem>
              <ToggleGroupItem id="pilates">
                {t("disciplines.kind.pilates")}
              </ToggleGroupItem>
            </ToggleGroup>
            <FieldDescription>{t("wizard.disciplineHint")}</FieldDescription>
          </Field>
          {save.isError ? <FieldError>{t("refusal.failed")}</FieldError> : null}
        </FieldGroup>
        <DialogFooter>
          <Button variant="ghost" onPress={onNext}>
            {t("wizard.skip")}
          </Button>
          <Button type="submit" isPending={save.isPending} isDisabled={!valid}>
            {t("wizard.next")}
          </Button>
        </DialogFooter>
      </form.Form>
    </form.AppForm>
  )
}

function FinishStep({
  overview,
  onDone,
}: {
  overview: OrganizationOverview
  onDone: () => void
}) {
  const { t } = useTranslation("organization")
  const complete = useCompleteSetup()
  return (
    <>
      <ul className="flex flex-col gap-1 text-sm">
        <li>{t("wizard.nextTemplates")}</li>
        <li>{t("wizard.nextDocuments")}</li>
        <li>{t("wizard.nextTeam")}</li>
      </ul>
      {complete.isError ? <FieldError>{t("refusal.failed")}</FieldError> : null}
      <DialogFooter>
        <Button
          isPending={complete.isPending}
          onPress={() => {
            complete.mutate(
              { organizationId: overview.organizationId },
              { onSuccess: onDone }
            )
          }}
        >
          {t("wizard.finish")}
        </Button>
      </DialogFooter>
    </>
  )
}
