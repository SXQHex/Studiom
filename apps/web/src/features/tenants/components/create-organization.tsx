import { useStore } from "@tanstack/react-form"
import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import type { PlanId } from "@workspace/contracts/plan"
import type { SetupRequest } from "@workspace/contracts/platform"
import { PlusIcon } from "lucide-react"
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
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { Label } from "@workspace/ui/components/label"

import { useAppForm } from "@/components/forms/app-form"
import { plansQuery } from "@/features/capabilities/api/queries"
import { platformSettingsQuery } from "@/features/system/api/settings"
import { ApiRequestError } from "@/lib/api/client"

import { useCreateOrganization } from "../api/queries"
import { slugOf } from "../api/slug"

type Start = "trial" | "active"
const noSlug: string | null = null
const firstPlan: PlanId = "starter"
const firstStart: Start = "trial"

/**
 * "Organizasyon oluştur": the organization, its plan and the owner to invite.
 * From the setup queue the form starts with what the person sent.
 */
export function CreateOrganization({ request }: { request?: SetupRequest }) {
  const { t } = useTranslation(["platform", "shell"])
  const [open, setOpen] = useState(false)

  return (
    <DialogTrigger isOpen={open} onOpenChange={setOpen}>
      {request === undefined ? (
        <Button>
          <PlusIcon data-icon="inline-start" />
          {t("create.open")}
        </Button>
      ) : (
        <Button
          variant="outline"
          size="sm"
          aria-label={t("queue.createFor", { name: request.organizationName })}
        >
          {t("create.open")}
        </Button>
      )}
      <Dialog closeLabel={t("shell:close")} className="sm:max-w-lg">
        <CreateOrganizationForm
          request={request}
          onDone={() => {
            setOpen(false)
          }}
        />
      </Dialog>
    </DialogTrigger>
  )
}

function CreateOrganizationForm({
  request,
  onDone,
}: {
  request: SetupRequest | undefined
  onDone: () => void
}) {
  const { t } = useTranslation(["platform", "shell"])
  const trialDays = useQuery(platformSettingsQuery).data?.trialDays
  const navigate = useNavigate()
  const plans = useQuery(plansQuery)
  const create = useCreateOrganization()
  const form = useAppForm({
    defaultValues: {
      name: request?.organizationName ?? "",
      slug: noSlug,
      plan: firstPlan,
      start: firstStart,
      ownerFirstName: request?.firstName ?? "",
      ownerLastName: request?.lastName ?? "",
      ownerEmail: request?.email ?? "",
    },
    onSubmit: ({ value }) => {
      create.mutate(
        {
          ...(request === undefined ? {} : { setupRequestId: request.id }),
          name: value.name.trim(),
          slug: value.slug ?? slugOf(value.name),
          planId: value.plan,
          start: value.start,
          owner: {
            firstName: value.ownerFirstName.trim(),
            lastName: value.ownerLastName.trim(),
            email: value.ownerEmail.trim(),
          },
        },
        {
          onSuccess: ({ organization }) => {
            onDone()
            void navigate({
              to: "/platform/tenants/organizations/$organizationId",
              params: { organizationId: organization.id },
            })
          },
        }
      )
    },
  })
  const name = useStore(form.store, (state) => state.values.name)
  const slug = useStore(form.store, (state) => state.values.slug)
  const plan = useStore(form.store, (state) => state.values.plan)
  const start = useStore(form.store, (state) => state.values.start)
  const address = slug ?? slugOf(name)
  const slugTaken =
    create.error instanceof ApiRequestError &&
    create.error.reason === "slug_taken"

  // Each plan once, by its latest version.
  const planNames = new Map(
    (plans.data?.items ?? [])
      .toSorted((a, b) => a.version - b.version)
      .map((p) => [p.id, p.name])
  )

  return (
    <form.AppForm>
      <form.Form className="gap-6">
        <DialogHeader>
          <DialogTitle>{t("create.title")}</DialogTitle>
          <DialogDescription>{t("create.description")}</DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="org-name">{t("create.name")}</FieldLabel>
            <Input
              id="org-name"
              required
              autoComplete="off"
              value={name}
              onChange={(event) => {
                form.setFieldValue("name", event.target.value)
              }}
            />
          </Field>
          <Field data-invalid={slugTaken || undefined}>
            <FieldLabel htmlFor="org-slug">{t("create.slug")}</FieldLabel>
            <Input
              id="org-slug"
              required
              pattern="[a-z0-9\-]+"
              title={t("create.slugRule")}
              autoComplete="off"
              aria-invalid={slugTaken || undefined}
              aria-describedby="org-slug-hint"
              value={address}
              onChange={(event) => {
                form.setFieldValue("slug", event.target.value)
              }}
            />
            {slugTaken ? (
              <FieldError>{t("create.slugTaken")}</FieldError>
            ) : (
              <FieldDescription id="org-slug-hint">
                {t("create.slugHint", { slug: address || "…" })}
              </FieldDescription>
            )}
          </Field>
          <Field>
            <Label id="org-plan" className="text-sm font-medium">
              {t("create.plan")}
            </Label>
            <ToggleGroup
              aria-labelledby="org-plan"
              variant="outline"
              selectionMode="single"
              disallowEmptySelection
              selectedKeys={[plan]}
              onSelectionChange={(keys) => {
                const [next] = [...keys]
                if (next === "starter" || next === "pro" || next === "business")
                  form.setFieldValue("plan", next)
              }}
            >
              {(["starter", "pro", "business"] as const).map((id) => (
                <ToggleGroupItem key={id} id={id}>
                  {planNames.get(id) ?? id}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Field>
          <Field>
            <Label id="org-start" className="text-sm font-medium">
              {t("create.start")}
            </Label>
            <ToggleGroup
              aria-labelledby="org-start"
              variant="outline"
              selectionMode="single"
              disallowEmptySelection
              selectedKeys={[start]}
              onSelectionChange={(keys) => {
                const [next] = [...keys]
                if (next === "trial" || next === "active")
                  form.setFieldValue("start", next)
              }}
            >
              <ToggleGroupItem id="trial">
                {trialDays === undefined
                  ? t("create.trial")
                  : t("create.startTrial", { count: trialDays })}
              </ToggleGroupItem>
              <ToggleGroupItem id="active">
                {t("create.startActive")}
              </ToggleGroupItem>
            </ToggleGroup>
          </Field>
          <FieldSet>
            <FieldLegend>{t("create.owner")}</FieldLegend>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="owner-first">
                  {t("create.firstName")}
                </FieldLabel>
                <form.AppField name="ownerFirstName">
                  {(field) => <field.TextInput id="owner-first" required />}
                </form.AppField>
              </Field>
              <Field>
                <FieldLabel htmlFor="owner-last">
                  {t("create.lastName")}
                </FieldLabel>
                <form.AppField name="ownerLastName">
                  {(field) => <field.TextInput id="owner-last" required />}
                </form.AppField>
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="owner-email">{t("create.email")}</FieldLabel>
              <form.AppField name="ownerEmail">
                {(field) => (
                  <field.TextInput id="owner-email" type="email" required />
                )}
              </form.AppField>
              <FieldDescription>{t("create.emailHint")}</FieldDescription>
            </Field>
          </FieldSet>
          {create.isError && !slugTaken ? (
            <FieldError>{t("create.failed")}</FieldError>
          ) : null}
        </FieldGroup>
        <DialogFooter closeLabel={t("create.cancel")}>
          <Button type="submit" isDisabled={create.isPending}>
            {t("create.submit")}
          </Button>
        </DialogFooter>
      </form.Form>
    </form.AppForm>
  )
}
