import { paymentMethod } from "@workspace/contracts/commerce"
import { z } from "zod"

const reason = z.string().trim().min(1)

/** Collecting money against a debt, amounts in minor units. */
export const paymentForm = z.object({
  amountMinor: z.number().int().positive(),
  method: paymentMethod,
})

export const refundForm = z.object({
  amountMinor: z.number().int().nonnegative(),
  method: paymentMethod,
  reason,
})

export const debtCorrectionForm = z.object({
  amountMinor: z.number().int().nonnegative(),
  reason,
})
