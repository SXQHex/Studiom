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

import { plansQuery } from "@/features/capabilities/api/queries"
import { platformSettingsQuery } from "@/features/system/api/settings"
import { ApiRequestError } from "@/lib/api/client"

import { useCreateOrganization } from "../api/queries"
import { slugOf } from "../api/slug"

type Start = "trial" | "active"

const text = (data: FormData, key: string) => {
  const value = data.get(key)
  return typeof value === "string" ? value.trim() : ""
}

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
  const [name, setName] = useState(request?.organizationName ?? "")
  const [slug, setSlug] = useState<string | null>(null)
  const [plan, setPlan] = useState<PlanId>("starter")
  const [start, setStart] = useState<Start>("trial")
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
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        create.mutate(
          {
            ...(request === undefined ? {} : { setupRequestId: request.id }),
            name: name.trim(),
            slug: address,
            planId: plan,
            start,
            owner: {
              firstName: text(data, "ownerFirstName"),
              lastName: text(data, "ownerLastName"),
              email: text(data, "ownerEmail"),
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
      }}
    >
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
              setName(event.target.value)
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
              setSlug(event.target.value)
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
                setPlan(next)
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
              if (next === "trial" || next === "active") setStart(next)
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
              <Input
                id="owner-first"
                name="ownerFirstName"
                required
                defaultValue={request?.firstName}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="owner-last">
                {t("create.lastName")}
              </FieldLabel>
              <Input
                id="owner-last"
                name="ownerLastName"
                required
                defaultValue={request?.lastName}
              />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="owner-email">{t("create.email")}</FieldLabel>
            <Input
              id="owner-email"
              name="ownerEmail"
              type="email"
              required
              defaultValue={request?.email}
            />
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
    </form>
  )
}
