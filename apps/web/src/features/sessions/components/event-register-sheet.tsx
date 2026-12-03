import { useStore } from "@tanstack/react-form"
import { useMutation, useQuery } from "@tanstack/react-query"
import type { EventCandidate, EventDetail } from "@workspace/contracts/schedule"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { FieldSet } from "@workspace/ui/components/field"
import { Label } from "@workspace/ui/components/label"
import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group"

import { useAppForm } from "@/components/forms/app-form"
import { QueryState } from "@/components/layouts/query-state"
import { formatMoney } from "@/lib/intl"
import { useRefusalText } from "@/lib/refusal"

import { eventCandidatesQuery, registerEventMutation } from "../api/events"
import { activeOf, type EventText } from "./event-desk-text"
import {
  Effects,
  Segment,
  Warning,
  type Effect,
} from "@/components/desk/program-parts"
import {
  ProgramSheetBody,
  ProgramSheetFoot,
  ProgramSheetHead,
} from "@/components/desk/program-sheet"

type Step = 1 | 2 | 3
type How = "paid" | "due"
type Method = "transfer" | "cash"

const firstHow: How = "paid"
const firstMethod: Method = "transfer"

/**
 * "Katılımcı ekle" (target `#er-sheet`): pick a member, prepare a workshop's payment,
 * then confirm the place apart. A free event skips the payment step.
 */
export function EventRegisterSheet({
  detail,
  text,
  onClose,
  onDone,
}: {
  detail: EventDetail
  text: EventText
  onClose: () => void
  onDone: (notice: string) => void
}) {
  const { t } = useTranslation("center")
  const { event } = detail
  const query = useQuery(eventCandidatesQuery(event.id))
  return (
    <>
      <ProgramSheetHead
        title={t("eventDesk.register.title")}
        description={t("eventDesk.register.sub", {
          title: event.title,
          day: text.day,
        })}
      />
      <QueryState query={query}>
        {({ items }) => (
          <RegisterSteps
            detail={detail}
            text={text}
            candidates={items}
            onClose={onClose}
            onDone={onDone}
          />
        )}
      </QueryState>
    </>
  )
}

function RegisterSteps({
  detail,
  text,
  candidates,
  onClose,
  onDone,
}: {
  detail: EventDetail
  text: EventText
  candidates: readonly EventCandidate[]
  onClose: () => void
  onDone: (notice: string) => void
}) {
  const { t } = useTranslation("center")
  const refusal = useRefusalText()
  const { event } = detail
  const register = useMutation(registerEventMutation)
  const [step, setStep] = useState<Step>(1)
  const [error, setError] = useState("")
  const fee = event.fee
  const steps: readonly Step[] = fee === null ? [1, 3] : [1, 2, 3]
  const index = steps.indexOf(step)
  const taken = activeOf(detail.places).length
  const places = `${String(taken + 1)} / ${text.capacity}`
  const money = fee === null ? "" : formatMoney(fee, text.locale)
  /** The target's prepared payment reference ("ETK-2-421"). */
  const reference = `ETK-${String(Number(event.id.replaceAll(/\D/g, "")))}-${String(400 + detail.places.length + 12)}`

  const form = useAppForm({
    defaultValues: {
      personId: "",
      how: firstHow,
      method: firstMethod,
      confirmed: false,
    },
    onSubmit: async ({ value }) => {
      setError("")
      const who = candidates.find((c) => c.personId === value.personId)
      try {
        await register.mutateAsync({
          eventId: event.id,
          personId: value.personId,
          payment: fee === null ? null : value.how,
          method: fee !== null && value.how === "paid" ? value.method : null,
        })
        onDone(
          `${t("eventDesk.register.done", { name: who?.name ?? "" })}${
            fee === null
              ? ""
              : value.how === "paid"
                ? t("eventDesk.register.donePaid")
                : t("eventDesk.register.doneDue")
          }`
        )
      } catch (failure) {
        setError(refusal(failure))
      }
    },
  })
  const personId = useStore(form.store, (s) => s.values.personId)
  const how = useStore(form.store, (s) => s.values.how)
  const method = useStore(form.store, (s) => s.values.method)
  const confirmed = useStore(form.store, (s) => s.values.confirmed)
  const who = candidates.find((c) => c.personId === personId)

  const blockText = (c: EventCandidate) => {
    const block = c.block
    if (block === null) {
      return c.debt === null
        ? ""
        : t("eventDesk.register.debt", {
            amount: formatMoney(c.debt, text.locale),
          })
    }
    if (block.reason === "inactive_member") {
      return t("eventDesk.register.blockInactive")
    }
    if (block.reason === "no_package") {
      return t("eventDesk.register.blockPackage", {
        name: c.packageName ?? "-",
      })
    }
    return t("eventDesk.register.blockDocument", {
      title: detail.documentTitle ?? "",
    })
  }

  const preview: Effect[] = who
    ? [
        {
          label: t("eventDesk.register.places"),
          value: places,
          note:
            event.capacity !== null && taken + 1 === event.capacity
              ? t("eventDesk.register.lastPlace")
              : "",
        },
        fee === null
          ? {
              label: t("eventDesk.register.eligible"),
              value: who.packageName ?? "-",
              note: t("eventDesk.register.eligibleNote"),
            }
          : {
              label: t("eventDesk.register.fee"),
              value: money,
              note: t("eventDesk.register.feeNote"),
            },
        ...(detail.documentTitle === null
          ? []
          : [
              {
                label: t("eventDesk.register.document"),
                value: t("eventDesk.register.accepted"),
                note: detail.documentTitle,
              },
            ]),
      ]
    : []

  const methodText = (m: Method) =>
    m === "transfer"
      ? t("eventDesk.method.transfer")
      : t("eventDesk.method.cash")

  const summary: Effect[] = who
    ? [
        {
          label: t("eventDesk.register.member"),
          value: who.name,
          note: who.packageName ?? "",
        },
        {
          label: t("eventDesk.register.event"),
          value: event.title,
          note: `${text.day} · ${text.start}`,
        },
        { label: t("eventDesk.register.places"), value: places },
        fee === null
          ? {
              label: t("eventDesk.register.credit"),
              value: t("eventDesk.register.creditValue"),
              note: t("eventDesk.register.creditNote"),
            }
          : {
              label: t("eventDesk.register.payment"),
              value: `${money} · ${how === "paid" ? methodText(method) : t("eventDesk.register.later")}`,
              note:
                how === "paid"
                  ? t("eventDesk.register.prepared", { reference })
                  : t("eventDesk.register.owed"),
            },
      ]
    : []

  const stepName =
    step === 1
      ? t("eventDesk.register.pick")
      : step === 2
        ? t("eventDesk.register.prepare")
        : t("eventDesk.register.confirmStep")

  return (
    <form.AppForm>
      <form.Form className="flex min-h-0 flex-1 flex-col">
        <ProgramSheetBody>
          <p className="text-[0.8125rem] text-muted-foreground tabular-nums">
            {t("eventDesk.register.step", {
              index: index + 1,
              total: steps.length,
              name: stepName,
            })}
          </p>
          {step === 1 ? (
            <div className="grid gap-4">
              <form.Field name="personId">
                {(field) => (
                  <RadioGroup
                    value={field.state.value === "" ? null : field.state.value}
                    onChange={field.handleChange}
                    className="gap-2"
                  >
                    <Label className="mb-0.5 text-sm font-medium">
                      {t("eventDesk.register.member")}
                    </Label>
                    {candidates.map((c) => {
                      const block = blockText(c)
                      return (
                        <RadioGroupItem
                          key={c.personId}
                          value={c.personId}
                          isDisabled={c.block !== null}
                          className="rounded-lg border px-3 py-2.5 data-[selected]:border-foreground"
                        >
                          <span>
                            <b className="block font-medium">{c.name}</b>
                            <small className="block text-xs/normal text-muted-foreground">
                              {c.packageName ?? "-"}
                            </small>
                            {block === "" ? null : (
                              <small className="block text-xs/normal text-destructive">
                                {block}
                              </small>
                            )}
                          </span>
                        </RadioGroupItem>
                      )
                    })}
                  </RadioGroup>
                )}
              </form.Field>
              {who ? (
                <Effects
                  title={t("eventDesk.register.preview")}
                  rows={preview}
                />
              ) : null}
            </div>
          ) : null}
          {step === 2 ? (
            <div className="grid gap-4">
              <Effects
                title={t("eventDesk.register.items")}
                rows={[
                  { label: t("eventDesk.register.itemFee"), value: money },
                  {
                    label: t("eventDesk.register.discount"),
                    value: t("eventDesk.register.discountNone"),
                    note: t("eventDesk.register.discountNote"),
                  },
                  { label: t("eventDesk.register.total"), value: money },
                ]}
              />
              <div className="grid gap-1">
                <span className="text-sm font-medium">
                  {t("eventDesk.register.collect")}
                </span>
                <FieldSet
                  aria-label={t("eventDesk.register.collect")}
                  className="flex flex-row gap-0.5 rounded-lg bg-muted p-[3px]"
                >
                  {(["paid", "due"] as const).map((v) => (
                    <Segment
                      key={v}
                      isSelected={how === v}
                      onChange={() => {
                        form.setFieldValue("how", v)
                      }}
                    >
                      {v === "paid"
                        ? t("eventDesk.register.now")
                        : t("eventDesk.register.afterwards")}
                    </Segment>
                  ))}
                </FieldSet>
                <span className="text-xs text-muted-foreground">
                  {how === "paid"
                    ? t("eventDesk.register.nowHint")
                    : t("eventDesk.register.afterwardsHint", { amount: money })}
                </span>
              </div>
              {how === "paid" ? (
                <div className="grid gap-1">
                  <span className="text-sm font-medium">
                    {t("eventDesk.register.method")}
                  </span>
                  <FieldSet
                    aria-label={t("eventDesk.register.method")}
                    className="flex flex-row gap-0.5 rounded-lg bg-muted p-[3px]"
                  >
                    {(["transfer", "cash"] as const).map((v) => (
                      <Segment
                        key={v}
                        isSelected={method === v}
                        onChange={() => {
                          form.setFieldValue("method", v)
                        }}
                      >
                        {methodText(v)}
                      </Segment>
                    ))}
                  </FieldSet>
                </div>
              ) : null}
            </div>
          ) : null}
          {step === 3 ? (
            <div className="grid gap-4">
              <Effects title={t("eventDesk.register.summary")} rows={summary} />
              <form.AppField name="confirmed">
                {(field) => (
                  <field.CheckboxRowInput className="rounded-lg border px-3 py-2.5 data-[selected]:border-foreground">
                    <span>
                      <b className="block font-medium">
                        {t("eventDesk.register.confirm")}
                      </b>
                      <small className="block text-xs/normal text-muted-foreground">
                        {t("eventDesk.register.confirmNote")}
                      </small>
                    </span>
                  </field.CheckboxRowInput>
                )}
              </form.AppField>
            </div>
          ) : null}
          {error === "" ? null : <Warning>{error}</Warning>}
        </ProgramSheetBody>
        <ProgramSheetFoot>
          <Button
            variant="outline"
            onPress={() => {
              const back = steps[index - 1]
              if (back === undefined) onClose()
              else setStep(back)
            }}
          >
            {step === 1 ? t("eventDesk.dismiss") : t("eventDesk.register.back")}
          </Button>
          {step === 3 ? (
            <form.SubmitButton isDisabled={!confirmed}>
              {t("eventDesk.register.create")}
            </form.SubmitButton>
          ) : (
            <Button
              isDisabled={who === undefined}
              onPress={() => {
                const next = steps[index + 1]
                if (next !== undefined) setStep(next)
              }}
            >
              {step === 1
                ? t("eventDesk.register.next")
                : t("eventDesk.register.prepareButton")}
            </Button>
          )}
        </ProgramSheetFoot>
      </form.Form>
    </form.AppForm>
  )
}
