import { useStore } from "@tanstack/react-form"
import type { Plan, PlanId } from "@workspace/contracts/plan"
import type { Announcement } from "@workspace/contracts/platform"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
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
import { Textarea } from "@workspace/ui/components/textarea"

import { useAppForm } from "@/components/forms/app-form"
import { formatDay } from "@/lib/intl"

import {
  useDeleteAnnouncement,
  usePublishAnnouncement,
  useSaveAnnouncement,
} from "../api/announcements"
import { useSupportLabels } from "./labels"

/**
 * One announcement in the side panel. A new one or a draft is a form; a sent
 * one is read only, because it already reached the organizations.
 */
export function AnnouncementSheet({
  open,
  announcement,
  plans,
  audienceOf,
  onClose,
}: {
  open: boolean
  /** Undefined while open: a new announcement. */
  announcement: Announcement | undefined
  plans: readonly Plan[]
  audienceOf: (announcement: Announcement) => string
  onClose: () => void
}) {
  const { t } = useTranslation(["platform", "shell"])

  return (
    <Sheet
      isOpen={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
      closeLabel={t("shell:close")}
      className="sm:max-w-md"
    >
      {!open ? null : announcement?.status === "published" ? (
        <Sent announcement={announcement} audienceOf={audienceOf} />
      ) : (
        <Draft
          key={announcement?.id ?? "new"}
          announcement={announcement}
          plans={plans}
          onDone={onClose}
        />
      )}
    </Sheet>
  )
}

function Sent({
  announcement,
  audienceOf,
}: {
  announcement: Announcement
  audienceOf: (announcement: Announcement) => string
}) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const labels = useSupportLabels()

  return (
    <>
      <SheetHeader>
        <SheetTitle>{announcement.title}</SheetTitle>
        <SheetDescription>
          <Badge variant="secondary">{labels.notice.published}</Badge>
        </SheetDescription>
      </SheetHeader>
      <div className="flex flex-col gap-4 px-4 text-sm">
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
          <dt className="text-muted-foreground">
            {t("announcements.columns.audience")}
          </dt>
          <dd>{audienceOf(announcement)}</dd>
          <dt className="text-muted-foreground">{t("announcements.sentBy")}</dt>
          <dd>{announcement.authorName}</dd>
          <dt className="text-muted-foreground">
            {t("announcements.columns.date")}
          </dt>
          <dd className="tabular-nums">
            {formatDay(
              announcement.publishedAt ?? announcement.updatedAt,
              locale
            )}
          </dd>
        </dl>
        <p className="rounded-lg border px-3 py-2.5 whitespace-pre-line">
          {announcement.body}
        </p>
        <p className="text-muted-foreground">{t("announcements.sentText")}</p>
      </div>
    </>
  )
}

const noPlans: PlanId[] = []

function Draft({
  announcement,
  plans,
  onDone,
}: {
  announcement: Announcement | undefined
  plans: readonly Plan[]
  onDone: () => void
}) {
  const { t } = useTranslation(["platform", "shell"])
  const form = useAppForm({
    defaultValues: {
      title: announcement?.title ?? "",
      body: announcement?.body ?? "",
      planIds: announcement?.planIds ?? noPlans,
    },
    onSubmit: () => {
      save.mutate(input, { onSuccess: onDone })
    },
  })
  const title = useStore(form.store, (state) => state.values.title)
  const body = useStore(form.store, (state) => state.values.body)
  const planIds = useStore(form.store, (state) => state.values.planIds)
  // A new draft gets its id on the first save; later saves keep to it.
  const [savedId, setSavedId] = useState(announcement?.id)
  const save = useSaveAnnouncement()
  const publish = usePublishAnnouncement(setSavedId)
  const remove = useDeleteAnnouncement()
  const input = {
    ...(savedId ? { id: savedId } : {}),
    title: title.trim(),
    body: body.trim(),
    planIds,
  }
  const filled = input.title !== "" && input.body !== ""
  const busy = save.isPending || publish.isPending || remove.isPending
  const failed = save.isError || publish.isError || remove.isError

  return (
    <form.AppForm>
      <form.Form className="flex min-h-0 flex-1 flex-col">
        <SheetHeader>
          <SheetTitle>
            {announcement
              ? t("announcements.editTitle")
              : t("announcements.new")}
          </SheetTitle>
          <SheetDescription>{t("announcements.draftText")}</SheetDescription>
        </SheetHeader>
        <FieldGroup className="overflow-y-auto px-4">
          <Field>
            <FieldLabel htmlFor="notice-title">
              {t("announcements.columns.title")}
            </FieldLabel>
            <Input
              id="notice-title"
              required
              maxLength={120}
              autoComplete="off"
              value={title}
              onChange={(event) => {
                form.setFieldValue("title", event.target.value)
              }}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="notice-body">
              {t("announcements.body")}
            </FieldLabel>
            <Textarea
              id="notice-body"
              required
              maxLength={2000}
              rows={6}
              value={body}
              onChange={(event) => {
                form.setFieldValue("body", event.target.value)
              }}
            />
          </Field>
          <FieldSet>
            <FieldLegend variant="label">
              {t("announcements.columns.audience")}
            </FieldLegend>
            <FieldDescription>
              {t("announcements.audienceHint")}
            </FieldDescription>
            <div className="flex flex-col gap-3">
              {plans.map((plan) => (
                <Field key={plan.id} orientation="horizontal">
                  <Checkbox
                    id={`notice-plan-${plan.id}`}
                    isSelected={planIds.includes(plan.id)}
                    onChange={(on) => {
                      form.setFieldValue("planIds", (current) =>
                        on
                          ? [...current, plan.id]
                          : current.filter((id) => id !== plan.id)
                      )
                    }}
                  />
                  <FieldLabel
                    htmlFor={`notice-plan-${plan.id}`}
                    className="font-normal"
                  >
                    {plan.name}
                  </FieldLabel>
                </Field>
              ))}
            </div>
          </FieldSet>
          {failed ? <FieldError>{t("announcements.failed")}</FieldError> : null}
        </FieldGroup>
        <SheetFooter>
          <Button
            isPending={publish.isPending}
            isDisabled={!filled || (busy && !publish.isPending)}
            onPress={() => {
              publish.mutate(input, { onSuccess: onDone })
            }}
          >
            {t("announcements.publish")}
          </Button>
          <Button
            type="submit"
            variant="outline"
            isPending={save.isPending}
            isDisabled={busy && !save.isPending}
          >
            {t("announcements.saveDraft")}
          </Button>
          {announcement ? (
            <Button
              variant="ghost"
              isPending={remove.isPending}
              isDisabled={busy && !remove.isPending}
              onPress={() => {
                remove.mutate(announcement.id, { onSuccess: onDone })
              }}
            >
              {t("announcements.deleteDraft")}
            </Button>
          ) : null}
        </SheetFooter>
      </form.Form>
    </form.AppForm>
  )
}
