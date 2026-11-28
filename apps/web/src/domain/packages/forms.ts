import { paymentMethod } from "@workspace/contracts/commerce"
import { calendarDate } from "@workspace/contracts/primitives"
import { z } from "zod"

const reason = z.string().trim()

/** The sale form, amounts in minor units. The page knows the center and the member. */
export const saleForm = z
  .object({
    templateId: z.string().min(1),
    amountMinor: z.number().int().nonnegative(),
    startsOn: calendarDate,
    /** 0 sells on credit. */
    paidMinor: z.number().int().nonnegative(),
    method: paymentMethod,
    reason,
  })
  .refine((form) => form.paidMinor <= form.amountMinor, {
    path: ["paidMinor"],
    message: "More than the price",
  })
export type SaleForm = z.infer<typeof saleForm>

/** The request of a filled sale form; empty parts are left out. */
export function saleRequest(
  form: SaleForm,
  target: { centerId: string; personId: string }
) {
  return {
    ...target,
    templateId: form.templateId,
    amountMinor: form.amountMinor,
    startsOn: form.startsOn,
    ...(form.paidMinor > 0
      ? { payment: { amountMinor: form.paidMinor, method: form.method } }
      : {}),
    ...(form.reason === "" ? {} : { reason: form.reason }),
  }
}

export const freezeForm = z.object({ days: z.number().int().positive() })

export const creditsForm = z.object({
  delta: z
    .number()
    .int()
    .refine((value) => value !== 0),
  reason: reason.min(1),
})
