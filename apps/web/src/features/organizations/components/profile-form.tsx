import { useStore } from "@tanstack/react-form"
import {
  accentColor,
  organizationProfile,
  type AccentColor,
  type OrganizationProfile,
} from "@workspace/contracts/organization-admin"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Status } from "@workspace/ui/components/status"
import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"
import {
  RadioGroup,
  RadioGroupSwatch,
} from "@workspace/ui/components/radio-group"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { Textarea } from "@workspace/ui/components/textarea"

import { useAppForm } from "@/components/forms/app-form"
import { useSaveProfile } from "../api/admin"
import { CheckboxRow, OptionSelect } from "./fields"
import { useOrganizationLabels, useRefusal } from "./labels"

type Draft = Omit<OrganizationProfile, "updatedAt" | "updatedByName">

/**
 * Brand accents for the member page, the public page and e-mails. They never
 * recolor the management interface (reference drawing, Ayarlar › Marka).
 */
const accentSwatch: Record<AccentColor, string> = {
  graphite: "oklch(0.32 0.01 260)",
  ocean: "oklch(0.45 0.13 245)",
  forest: "oklch(0.43 0.1 155)",
  plum: "oklch(0.42 0.14 320)",
  ember: "oklch(0.45 0.15 40)",
}

const slugShape = organizationProfile.shape.publicPage.shape.slug
const logoTypes = ["image/png", "image/svg+xml", "image/webp"]
const maxLogoBytes = 1_000_000

/** Profile, brand and the public page: one form, one save (ADR-003: both roles). */
export function ProfileForm({
  profile,
  eventsInPlan,
  savedLine,
}: {
  profile: OrganizationProfile
  eventsInPlan: boolean
  savedLine: string | null
}) {
  const { t } = useTranslation("organization")
  const labels = useOrganizationLabels()
  const refusal = useRefusal()
  const save = useSaveProfile()
  const { updatedAt: _a, updatedByName: _b, ...initial } = profile
  const form = useAppForm({
    defaultValues: {
      draft: initial,
    },
    onSubmit: () => {
      if (!valid) return
      const { consentVersion: _v, ...publicPage } = page
      save.mutate(
        {
          ...draft,
          displayName: draft.displayName.trim(),
          publicPage: { ...publicPage, consentText: page.consentText.trim() },
        },
        {
          onSuccess: () => {
            setSaved(true)
          },
        }
      )
    },
  })
  const draft = useStore(form.store, (state) => state.values.draft)
  const [saved, setSaved] = useState(false)
  const [logoError, setLogoError] = useState(false)
  const set = (next: Partial<Draft>) => {
    setSaved(false)
    form.setFieldValue("draft", { ...draft, ...next })
  }
  const page = draft.publicPage
  const setPage = (next: Partial<Draft["publicPage"]>) => {
    set({ publicPage: { ...page, ...next } })
  }
  const slugValid = slugShape.safeParse(page.slug).success
  const nameValid = draft.displayName.trim().length >= 2
  const consentValid = page.consentText.trim().length >= 20
  const consentChanged =
    page.consentText.trim() !== profile.publicPage.consentText
  const valid = slugValid && nameValid && consentValid

  return (
    <form.AppForm>
      <form.Form className="gap-4 md:gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{t("profile.infoTitle")}</CardTitle>
            <CardDescription>{t("profile.infoText")}</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup className="grid gap-6 @3xl/main:grid-cols-2">
              <Field data-invalid={nameValid ? undefined : true}>
                <FieldLabel htmlFor="profile-name">
                  {t("profile.name")}
                </FieldLabel>
                <Input
                  id="profile-name"
                  value={draft.displayName}
                  aria-invalid={!nameValid}
                  onChange={(event) => {
                    set({ displayName: event.target.value })
                  }}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="profile-email">
                  {t("profile.email")}
                </FieldLabel>
                <Input
                  id="profile-email"
                  type="email"
                  value={draft.contactEmail}
                  onChange={(event) => {
                    set({ contactEmail: event.target.value })
                  }}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="profile-phone">
                  {t("profile.phone")}
                </FieldLabel>
                <Input
                  id="profile-phone"
                  type="tel"
                  inputMode="tel"
                  value={draft.phone}
                  onChange={(event) => {
                    set({ phone: event.target.value })
                  }}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="profile-web">
                  {t("profile.website")}
                </FieldLabel>
                <Input
                  id="profile-web"
                  type="url"
                  value={draft.website}
                  onChange={(event) => {
                    set({ website: event.target.value })
                  }}
                />
              </Field>
              <Field className="@3xl/main:col-span-2">
                <FieldLabel htmlFor="profile-about">
                  {t("profile.about")}
                </FieldLabel>
                <Textarea
                  id="profile-about"
                  rows={3}
                  maxLength={600}
                  value={draft.about}
                  onChange={(event) => {
                    set({ about: event.target.value })
                  }}
                />
                <FieldDescription>{t("profile.aboutHint")}</FieldDescription>
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("profile.brandTitle")}</CardTitle>
            <CardDescription>{t("profile.brandText")}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6 @3xl/main:grid-cols-2">
            <FieldGroup>
              <RadioGroup
                className="flex flex-col gap-2"
                value={draft.accent}
                onChange={(value) => {
                  const next = accentColor.safeParse(value)
                  if (next.success) set({ accent: next.data })
                }}
              >
                <Label className="text-sm font-medium">
                  {t("profile.accentLabel")}
                </Label>
                <div className="flex flex-wrap gap-2">
                  {accentColor.options.map((color) => (
                    <RadioGroupSwatch
                      key={color}
                      value={color}
                      aria-label={labels.accent[color]}
                      color={accentSwatch[color]}
                    />
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">
                  {labels.accent[draft.accent]}
                </p>
              </RadioGroup>
              <Field data-invalid={logoError ? true : undefined}>
                <FieldLabel htmlFor="profile-logo">
                  {t("profile.logo")}
                </FieldLabel>
                <Input
                  id="profile-logo"
                  type="file"
                  accept={logoTypes.join(",")}
                  aria-describedby="profile-logo-text"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (!file) return
                    const ok =
                      logoTypes.includes(file.type) && file.size <= maxLogoBytes
                    setLogoError(!ok)
                    if (ok) set({ logoName: file.name })
                  }}
                />
                <FieldDescription id="profile-logo-text">
                  {draft.logoName
                    ? t("profile.logoCurrent", { name: draft.logoName })
                    : t("profile.logoHint")}
                </FieldDescription>
                {logoError ? (
                  <FieldError>{t("profile.logoInvalid")}</FieldError>
                ) : null}
                {draft.logoName ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="self-start"
                    onPress={() => {
                      set({ logoName: null })
                    }}
                  >
                    {t("profile.logoRemove")}
                  </Button>
                ) : null}
              </Field>
            </FieldGroup>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">{t("profile.preview")}</p>
              <div className="flex flex-col gap-3 rounded-xl border p-4">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-10 items-center justify-center rounded-lg text-base font-semibold text-white"
                    style={{ backgroundColor: accentSwatch[draft.accent] }}
                  >
                    {draft.displayName
                      .trim()
                      .slice(0, 1)
                      .toLocaleUpperCase("tr")}
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">
                      {draft.displayName}
                    </span>
                    <span className="truncate text-sm text-muted-foreground">
                      {draft.contactEmail}
                    </span>
                  </div>
                </div>
                <span
                  className="self-start rounded-md px-3 py-1.5 text-sm font-medium text-white"
                  style={{ backgroundColor: accentSwatch[draft.accent] }}
                >
                  {t("profile.previewButton")}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("profile.publicTitle")}</CardTitle>
            <CardDescription>{t("profile.publicText")}</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <CheckboxRow
                id="public-published"
                label={t("profile.published")}
                description={t("profile.publishedText")}
                isSelected={page.published}
                onChange={(published) => {
                  setPage({ published })
                }}
              />
              <Field data-invalid={slugValid ? undefined : true}>
                <FieldLabel htmlFor="public-slug">
                  {t("profile.slug")}
                </FieldLabel>
                <InputGroup className="max-w-md">
                  <InputGroupAddon>
                    <span className="text-muted-foreground">/s/</span>
                  </InputGroupAddon>
                  <InputGroupInput
                    id="public-slug"
                    value={page.slug}
                    spellCheck={false}
                    autoComplete="off"
                    aria-invalid={!slugValid}
                    aria-describedby="public-slug-text"
                    onChange={(event) => {
                      setPage({ slug: event.target.value.toLowerCase() })
                    }}
                  />
                </InputGroup>
                <FieldDescription id="public-slug-text">
                  {t("profile.slugHint")}
                </FieldDescription>
              </Field>
              <OptionSelect
                label={t("profile.availability")}
                value={page.availability}
                options={[
                  { id: "status", label: t("profile.availabilityStatus") },
                  { id: "count", label: t("profile.availabilityCount") },
                ]}
                onChange={(availability) => {
                  setPage({ availability })
                }}
              />
              <CheckboxRow
                id="public-schedule"
                label={t("profile.showSchedule")}
                description={t("profile.showScheduleText")}
                isSelected={page.showSchedule}
                onChange={(showSchedule) => {
                  setPage({ showSchedule })
                }}
              />
              <CheckboxRow
                id="public-instructors"
                label={t("profile.showInstructors")}
                description={t("profile.showInstructorsText")}
                isSelected={page.showInstructors}
                onChange={(showInstructors) => {
                  setPage({ showInstructors })
                }}
              />
              <CheckboxRow
                id="public-events"
                label={t("profile.showEvents")}
                description={
                  eventsInPlan
                    ? t("profile.showEventsText")
                    : t("profile.eventsOutOfPlan")
                }
                isSelected={eventsInPlan && page.showEvents}
                isDisabled={!eventsInPlan}
                onChange={(showEvents) => {
                  setPage({ showEvents })
                }}
              />
              <CheckboxRow
                id="public-form"
                label={t("profile.applicationsOpen")}
                description={t("profile.applicationsOpenText")}
                isSelected={page.applicationsOpen}
                onChange={(applicationsOpen) => {
                  setPage({ applicationsOpen })
                }}
              />
              <Field data-invalid={consentValid ? undefined : true}>
                <FieldLabel htmlFor="public-consent">
                  {t("profile.consent")}
                </FieldLabel>
                <Textarea
                  id="public-consent"
                  rows={2}
                  value={page.consentText}
                  aria-invalid={!consentValid}
                  aria-describedby="public-consent-text"
                  onChange={(event) => {
                    setPage({ consentText: event.target.value })
                  }}
                />
                <FieldDescription id="public-consent-text">
                  {consentChanged
                    ? t("profile.consentNext", {
                        version: profile.publicPage.consentVersion + 1,
                      })
                    : t("profile.consentVersion", {
                        version: profile.publicPage.consentVersion,
                      })}
                </FieldDescription>
              </Field>
            </FieldGroup>
          </CardContent>
          <CardFooter className="flex flex-wrap items-center gap-3">
            <Button
              type="submit"
              isPending={save.isPending}
              isDisabled={!valid}
            >
              {t("profile.save")}
            </Button>
            <Status className="text-sm text-muted-foreground">
              {save.isError
                ? refusal(save.error)
                : saved
                  ? t("profile.saved")
                  : savedLine}
            </Status>
          </CardFooter>
        </Card>
      </form.Form>
    </form.AppForm>
  )
}
