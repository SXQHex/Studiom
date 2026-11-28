import { z } from "zod"

import {
  debt,
  memberCredit,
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

export const centerPriceSet = defineOperation("center_price_set_v1", {
  request: z.object({
    centerId: id,
    templateId: id,
    amountMinor,
    /** Required when the price deviates more than 15%. */
    reason: reason.optional(),
  }),
  response: centerPrice,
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

/** Adds or removes credits by hand (an exception). */
export const packageAdjustCredits = defineOperation(
  "package_adjust_credits_v1",
  {
    request: z.object({
      packageId: id,
      delta: z
        .number()
        .int()
        .refine((value) => value !== 0, { message: "Nothing to change" }),
      reason,
    }),
    response: soldPackage,
  }
)

const changeTarget = {
  packageId: id,
  templateId: id,
  /** Omit to charge the center's price. */
  amountMinor: z.number().int().nonnegative().optional(),
}

/** What changing a package would do, shown before it is confirmed. */
export const packageChangePreview = defineOperation(
  "package_change_preview_v1",
  {
    request: z.object(changeTarget),
    response: z.object({
      price: money,
      /** Unused money of the old package taken off the new price. */
      applied: money,
      /** What is left to pay for the new package. */
      due: money,
      /** Unused money beyond the new price: stays as the member's credit. */
      surplus: money,
      /** What the member still owes for what was used of the old one. */
      debtAfter: money,
      bookingsToCancel: z.number().int().nonnegative(),
      /** A refund-free package leaves money over: only the manager decides. */
      needsManager: z.boolean(),
    }),
  }
)

/** Closes a package and sells another in its place, starting today. */
export const packageChange = defineOperation("package_change_v1", {
  request: z.object({
    ...changeTarget,
    payment: z.object({ amountMinor, method: paymentMethod }).optional(),
    debtDueOn: calendarDate.optional(),
    /** What happens to money beyond the new price; `forfeit` is the manager's. */
    surplus: z.enum(["credit", "forfeit"]).default("credit"),
    /** Required when the price differs from the center's, or to forfeit. */
    reason: reason.optional(),
  }),
  response: z.object({
    previous: soldPackage,
    package: soldPackage,
    payment: payment.nullable(),
    debt: debt.nullable(),
    credit: memberCredit.nullable(),
  }),
})

export const memberCreditsList = defineOperation("member_credits_list_v1", {
  request: z.object({
    organizationId: id.optional(),
    centerId: id.optional(),
    personId: id.optional(),
  }),
  response: listResponse(memberCredit),
})

/** Sets a member's credit off against one of their debts at the same center. */
export const creditApply = defineOperation("credit_apply_v1", {
  request: z.object({
    creditId: id,
    debtId: id,
    /** Omit to apply as much as fits. */
    amountMinor: amountMinor.optional(),
  }),
  response: z.object({ credit: memberCredit, debt }),
})

/** What refunding a package would do, shown before it is confirmed. */
export const refundPreview = defineOperation("package_refund_preview_v1", {
  request: z.object({ packageId: id }),
  response: z.object({
    paid: money,
    /** Paid money not covered by what was used. */
    suggested: money,
    /** What the member still owes afterwards for what was used. */
    debtAfter: money,
    bookingsToCancel: z.number().int().nonnegative(),
  }),
})

/** Refunds and closes a package (an exception). */
export const packageRefund = defineOperation("package_refund_v1", {
  request: z.object({
    packageId: id,
    amountMinor: z.number().int().nonnegative(),
    method: paymentMethod,
    reason,
  }),
  response: z.object({
    package: soldPackage,
    payment: payment.nullable(),
    debt: debt.nullable(),
  }),
})

/** Collects all or part of a debt. */
export const paymentRecord = defineOperation("payment_record_v1", {
  request: z.object({ debtId: id, amountMinor, method: paymentMethod }),
  response: z.object({ payment, debt }),
})

/** Sets an open debt to a new amount; 0 writes it off (an exception). */
export const debtCorrect = defineOperation("debt_correct_v1", {
  request: z.object({
    debtId: id,
    amountMinor: z.number().int().nonnegative(),
    reason,
  }),
  response: debt,
})
