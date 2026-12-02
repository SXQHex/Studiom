import { useStore } from "@tanstack/react-form"
import {
  bookingPolicy,
  defaultBookingPolicy,
  type BookingPolicy,
  type Policies,
} from "@workspace/contracts/organization-admin"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { z } from "zod"

import { Status } from "@workspace/ui/components/status"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { FieldError, FieldGroup } from "@workspace/ui/components/field"

import { useAppForm } from "@/components/forms/app-form"
import { formatDay } from "@/lib/intl"

import { usePublishPolicies } from "../api/queries"
import { CheckboxRow, OptionSelect } from "./fields"
import { useRefusal } from "./labels"

const same = (a: BookingPolicy, b: BookingPolicy) =>
  bookingPolicy.keyof().options.every((k) => a[k] === b[k])

/** The booking defaults every center starts from, published as versions. */
export function PolicyForm({ policies }: { policies: Policies }) {
  const { t, i18n } = useTranslation("organization")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const refusal = useRefusal()
  const publish = usePublishPolicies()
  const live = policies.versions[0]
  const [published, setPublished] = useState(false)
  const form = useAppForm({
    defaultValues: { policy: live?.policy ?? defaultBookingPolicy },
    validators: { onSubmit: z.object({ policy: bookingPolicy }) },
    onSubmit: ({ value }) => {
      if (!live || same(value.policy, live.policy)) return
      publish.mutate(
        {
          organizationId: policies.organizationId,
          baseVersion: live.version,
          policy: value.policy,
        },
        {
          onSuccess: () => {
            setPublished(true)
          },
        }
      )
    },
  })
  const draft = useStore(form.store, (state) => state.values.policy)
  if (!live) return null
  const unchanged = same(draft, live.policy)
  const change = (next: Partial<BookingPolicy>) => {
    setPublished(false)
    form.setFieldValue("policy", { ...draft, ...next })
  }

  return (
    <>
      <Card>
        <form.AppForm>
          <form.Form className="gap-6">
            <CardHeader>
              <CardTitle>{t("policies.bookingTitle")}</CardTitle>
              <CardDescription>{t("policies.bookingText")}</CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <div className="grid gap-6 @3xl/main:grid-cols-2">
                  <OptionSelect
                    label={t("policies.opens")}
                    hint={t("policies.opensHint")}
                    value={String(draft.bookingOpensDays)}
                    options={(["7", "14", "30"] as const).map((d) => ({
                      id: d,
                      label: t("policies.daysBefore", { count: Number(d) }),
                    }))}
                    onChange={(d) => {
                      change({
                        bookingOpensDays: d === "7" ? 7 : d === "14" ? 14 : 30,
                      })
                    }}
                  />
                  <OptionSelect
                    label={t("policies.freeCancel")}
                    hint={t("policies.freeCancelHint")}
                    value={String(draft.freeCancelHours)}
                    options={(["2", "6", "12", "24"] as const).map((h) => ({
                      id: h,
                      label: t("policies.hoursBefore", { count: Number(h) }),
                    }))}
                    onChange={(h) => {
                      change({
                        freeCancelHours:
                          h === "2" ? 2 : h === "6" ? 6 : h === "12" ? 12 : 24,
                      })
                    }}
                  />
                  <OptionSelect
                    label={t("policies.attendance")}
                    hint={t("policies.attendanceHint")}
                    value={
                      draft.attendanceClosesHours === null
                        ? "manual"
                        : String(draft.attendanceClosesHours)
                    }
                    options={[
                      { id: "1", label: t("policies.afterEnd", { count: 1 }) },
                      {
                        id: "24",
                        label: t("policies.afterEnd", { count: 24 }),
                      },
                      { id: "manual", label: t("policies.manual") },
                    ]}
                    onChange={(v) => {
                      change({
                        attendanceClosesHours:
                          v === "manual" ? null : v === "1" ? 1 : 24,
                      })
                    }}
                  />
                  <OptionSelect
                    label={t("policies.offer")}
                    hint={t("policies.offerHint")}
                    value={String(draft.offerMinutes)}
                    options={(["15", "30", "60", "120"] as const).map((m) => ({
                      id: m,
                      label: t("policies.minutes", { count: Number(m) }),
                    }))}
                    onChange={(m) => {
                      change({
                        offerMinutes:
                          m === "15"
                            ? 15
                            : m === "30"
                              ? 30
                              : m === "60"
                                ? 60
                                : 120,
                      })
                    }}
                  />
                </div>
                <CheckboxRow
                  id="policy-late"
                  label={t("policies.lateCancel")}
                  description={t("policies.lateCancelText")}
                  isSelected={draft.lateCancelUsesCredit}
                  onChange={(on) => {
                    change({ lateCancelUsesCredit: on })
                  }}
                />
                <CheckboxRow
                  id="policy-noshow"
                  label={t("policies.noShow")}
                  description={t("policies.noShowText")}
                  isSelected={draft.noShowUsesCredit}
                  onChange={(on) => {
                    change({ noShowUsesCredit: on })
                  }}
                />
                {publish.isError ? (
                  <FieldError>{refusal(publish.error)}</FieldError>
                ) : null}
              </FieldGroup>
            </CardContent>
            <CardFooter className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                isPending={publish.isPending}
                isDisabled={unchanged}
              >
                {t("policies.publish", { version: live.version + 1 })}
              </Button>
              <Button
                variant="ghost"
                isDisabled={same(draft, defaultBookingPolicy)}
                onPress={() => {
                  setPublished(false)
                  form.setFieldValue("policy", defaultBookingPolicy)
                }}
              >
                {t("policies.reset")}
              </Button>
              <Status className="text-sm text-muted-foreground">
                {published
                  ? t("policies.published", { version: live.version })
                  : t("policies.inForce", {
                      version: live.version,
                      date: formatDay(live.publishedAt, locale),
                    })}
              </Status>
            </CardFooter>
          </form.Form>
        </form.AppForm>
      </Card>
      <PolicyHistory policies={policies} />
    </>
  )
}

function PolicyHistory({ policies }: { policies: Policies }) {
  const { t, i18n } = useTranslation("organization")
  const locale = i18n.resolvedLanguage ?? i18n.language
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("policies.historyTitle")}</CardTitle>
        <CardDescription>{t("policies.historyText")}</CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col divide-y text-sm">
          {policies.versions.map((v, index) => (
            <li key={v.version} className="flex flex-col gap-0.5 py-2">
              <span className="font-medium tabular-nums">
                {t("policies.versionLine", {
                  version: v.version,
                  date: formatDay(v.publishedAt, locale),
                  name: v.publishedByName,
                })}
                {index === 0 ? ` · ${t("policies.live")}` : ""}
              </span>
              <span className="text-muted-foreground">
                {t("policies.summary", {
                  opens: v.policy.bookingOpensDays,
                  cancel: v.policy.freeCancelHours,
                  offer: v.policy.offerMinutes,
                })}
              </span>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  )
}
