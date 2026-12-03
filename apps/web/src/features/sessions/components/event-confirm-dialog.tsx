import { useStore } from "@tanstack/react-form"
import { useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogTitle } from "@workspace/ui/components/dialog"
import { Field, FieldLabel } from "@workspace/ui/components/field"

import { SelectBoxOption } from "@/components/forms/select-box"
import { useAppForm } from "@/components/forms/app-form"
import { useRefusalText } from "@/lib/refusal"

import { Effects, Warning, type Effect } from "@/components/desk/program-parts"
import { dangerButton } from "./session-desk-parts"

type Method = "transfer" | "cash" | "card"

/** What the shared confirmation asks (target `dlg(o)`): its effects and what it needs. */
export interface ConfirmSpec {
  title: string
  lead: ReactNode
  rows: readonly Effect[]
  /** Asks for the payment method above the effects ("Ödemeyi al"). */
  method?: boolean
  /** Asks for a reason that goes to the history. */
  why?: boolean
  /** A box to tick before going on, with its text. */
  confirm?: string
  ok: string
  danger?: boolean
  /** A check failed: the button stays off. */
  blocked?: boolean
  /** Does the change and returns the message to show. */
  run: (values: { reason: string; method: Method }) => Promise<string>
}

const firstMethod: Method = "transfer"

/**
 * The event desk's confirmation (target `#ed-dlg`): a title, what the change does,
 * a reason and a tick when the change needs them, and the button that does it.
 */
export function EventConfirmDialog({
  spec,
  onClose,
  onDone,
}: {
  spec: ConfirmSpec
  onClose: () => void
  onDone: (notice: string) => void
}) {
  const { t } = useTranslation(["center", "shell"])
  const refusal = useRefusalText()
  const [error, setError] = useState("")
  const form = useAppForm({
    defaultValues: { reason: "", confirmed: false, method: firstMethod },
    onSubmit: async ({ value }) => {
      setError("")
      try {
        onDone(
          await spec.run({ reason: value.reason.trim(), method: value.method })
        )
      } catch (failure) {
        setError(refusal(failure))
      }
    },
  })
  const reason = useStore(form.store, (s) => s.values.reason)
  const confirmed = useStore(form.store, (s) => s.values.confirmed)
  const off =
    spec.blocked === true ||
    (spec.why === true && reason.trim() === "") ||
    (spec.confirm !== undefined && !confirmed)

  return (
    <Dialog
      isOpen
      role="alertdialog"
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      closeLabel={t("shell:close")}
      showCloseButton={false}
      className="gap-0 bg-card p-0 sm:max-w-[30rem]"
    >
      <form.AppForm>
        <form.Form>
          <div className="px-5 pt-4">
            <DialogTitle className="text-base font-semibold">
              {spec.title}
            </DialogTitle>
          </div>
          <div className="grid gap-3 px-5 pt-3.5 pb-4">
            <div>
              <p className="mb-3 text-muted-foreground">{spec.lead}</p>
              {spec.method === true ? (
                <Field className="mb-3 gap-1">
                  <FieldLabel htmlFor="ed-pm" id="ed-pm-label">
                    {t("eventDesk.pay.method")}
                  </FieldLabel>
                  <form.AppField name="method">
                    {(field) => (
                      <field.SelectInput id="ed-pm" className="w-full">
                        <SelectBoxOption value="transfer">
                          {t("eventDesk.method.transfer")}
                        </SelectBoxOption>
                        <SelectBoxOption value="cash">
                          {t("eventDesk.method.cash")}
                        </SelectBoxOption>
                        <SelectBoxOption value="card">
                          {t("eventDesk.method.card")}
                        </SelectBoxOption>
                      </field.SelectInput>
                    )}
                  </form.AppField>
                </Field>
              ) : null}
              <Effects rows={spec.rows} />
            </div>
            {spec.why === true ? (
              <Field className="gap-1">
                <FieldLabel htmlFor="ed-dwhy" className="justify-between">
                  {t("eventDesk.why")}
                  <span className="text-xs/normal font-normal text-muted-foreground">
                    {t("eventDesk.whyHint")}
                  </span>
                </FieldLabel>
                <form.AppField name="reason">
                  {(field) => (
                    <field.TextAreaInput id="ed-dwhy" rows={2} required />
                  )}
                </form.AppField>
              </Field>
            ) : null}
            {spec.confirm === undefined ? null : (
              <form.AppField name="confirmed">
                {(field) => (
                  <field.CheckboxRowInput className="rounded-lg border px-3 py-2.5 data-[selected]:border-foreground">
                    <b className="font-medium">{spec.confirm}</b>
                  </field.CheckboxRowInput>
                )}
              </form.AppField>
            )}
            {error === "" ? null : <Warning>{error}</Warning>}
          </div>
          <div className="flex justify-end gap-2 rounded-b-xl border-t bg-muted/50 px-5 py-2.5">
            <Button variant="outline" slot="close">
              {t("eventDesk.dismiss")}
            </Button>
            <form.SubmitButton
              isDisabled={off}
              {...(spec.danger === true
                ? { variant: "outline", className: dangerButton }
                : {})}
            >
              {spec.ok}
            </form.SubmitButton>
          </div>
        </form.Form>
      </form.AppForm>
    </Dialog>
  )
}
