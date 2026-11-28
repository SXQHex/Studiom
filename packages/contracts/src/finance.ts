import { z } from "zod"

import {
  debt,
  packageTemplate,
  payment,
  paymentMethod,
  soldPackage,
} from "./commerce"
import { defineOperation, listResponse } from "./operation"
import { calendarDate, id, money } from "./primitives"

/** Amounts are minor units in the center's currency. */
const amountMinor = z.number().int().positive()
const reason = z.string().trim().min(1)

/** What a center charges for one template it sells (ADR-004). */
export const centerPrice = z.object({
  template: packageTemplate,
  price: money,
  /** False while the center uses the suggested price. */
  custom: z.boolean(),
  /** More than 15% away from the suggested price. */
  deviates: z.boolean(),
})
export type CenterPrice = z.infer<typeof centerPrice>

/** The stored price a center entered for a template. */
export const storedPrice = z.object({
  id,
  centerId: id,
  templateId: id,
  price: money,
})
export type StoredPrice = z.infer<typeof storedPrice>

export const centerPricesList = defineOperation("center_prices_list_v1", {
  request: z.object({ centerId: id }),
  response: listResponse(centerPrice),
})

export const packageSell = defineOperation("package_sell_v1", {
  request: z.object({
    centerId: id,
    personId: id,
    templateId: id,
    /** Omit to charge the center's price; 0 is a free grant. */
    amountMinor: z.number().int().nonnegative().optional(),
    /** Omit to start today, or after the renewed package. */
    startsOn: calendarDate.optional(),
    /** What is paid now; the rest becomes a debt. */
    payment: z.object({ amountMinor, method: paymentMethod }).optional(),
    /** Omit for 14 days after the start. */
    debtDueOn: calendarDate.optional(),
    /** Required when the price differs from the center's price. */
    reason: reason.optional(),
    renewsPackageId: id.optional(),
  }),
  response: z.object({
    package: soldPackage,
    payment: payment.nullable(),
    debt: debt.nullable(),
  }),
})

export const packageFreeze = defineOperation("package_freeze_v1", {
  request: z.object({ packageId: id, days: z.number().int().positive() }),
  response: z.object({
    package: soldPackage,
    cancelledBookings: z.number().int().nonnegative(),
  }),
})

/** Ends a running freeze today; the unused days are given back. */
export const packageUnfreeze = defineOperation("package_unfreeze_v1", {
  request: z.object({ packageId: id }),
  response: soldPackage,
})

/** Collects all or part of a debt. */
export const paymentRecord = defineOperation("payment_record_v1", {
  request: z.object({ debtId: id, amountMinor, method: paymentMethod }),
  response: z.object({ payment, debt }),
})
