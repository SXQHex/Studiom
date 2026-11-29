import { paymentMethod } from "@workspace/contracts/commerce"
import { z } from "zod"

/** Collecting money against a debt, amounts in minor units. */
export const paymentForm = z.object({
  amountMinor: z.number().int().positive(),
  method: paymentMethod,
})
