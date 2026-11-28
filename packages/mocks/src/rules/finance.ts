import { parseDate, type CalendarDate } from "@internationalized/date"
import type {
  PackageTemplate,
  SoldPackage,
} from "@workspace/contracts/commerce"

/** A price this far from the suggested one is an exception (ADR-004). */
const deviationLimit = 0.15

export function deviates(amountMinor: number, template: PackageTemplate) {
  const suggested = template.suggestedPrice.amountMinor
  return Math.abs(amountMinor - suggested) > suggested * deviationLimit
}

/** Why a sale price needs a reason, if it does (ADR-003). */
export function saleException(amountMinor: number, listMinor: number) {
  if (amountMinor === listMinor) return null
  if (amountMinor === 0) return "free_grant" as const
  return amountMinor < listMinor
    ? ("discount" as const)
    : ("price_deviation" as const)
}

export function daysBetween(from: string, to: string): number {
  return parseDate(to).compare(parseDate(from))
}

/** What a package that is not frozen says about itself. */
export function statusByCredits(pkg: SoldPackage) {
  const spent = pkg.creditsTotal !== null && pkg.creditsUsed >= pkg.creditsTotal
  return spent ? ("used_up" as const) : ("active" as const)
}

/** A freeze that has run out no longer shows as frozen. */
export function asOf(pkg: SoldPackage, today: CalendarDate): SoldPackage {
  const over = pkg.freeze !== null && pkg.freeze.until <= today.toString()
  return over && pkg.status === "frozen"
    ? Object.assign({}, pkg, { status: statusByCredits(pkg), freeze: null })
    : pkg
}

/** Whether the freeze blocks a session on this local day. */
export function frozenOn(pkg: SoldPackage, day: string): boolean {
  if (pkg.status !== "frozen") return false
  return (
    pkg.freeze === null || (day >= pkg.freeze.from && day < pkg.freeze.until)
  )
}

export interface RefundInput {
  price: number
  /** Payments minus refunds. */
  paid: number
  creditsTotal: number | null
  /** Credits already spent, without those only reserved for later. */
  creditsSpent: number
  startsOn: string
  expiresOn: string
  /** Freeze days granted, including what is left of a running freeze. */
  freezeDaysUsed: number
  /** The running freeze's end, if there is one. */
  frozenUntil: string | null
  today: string
}

/**
 * The used part of the price: by credits, or for an unlimited package by days.
 * Frozen days are not use, and a freeze's extension is not validity.
 * The rest of what was paid goes back, and unpaid use stays as a debt.
 */
export function refundAmounts(input: RefundInput) {
  const validity = Math.max(
    1,
    daysBetween(input.startsOn, input.expiresOn) - input.freezeDaysUsed
  )
  const stillFrozen =
    input.frozenUntil === null
      ? 0
      : Math.max(0, daysBetween(input.today, input.frozenUntil))
  const frozenSoFar = Math.max(0, input.freezeDaysUsed - stillFrozen)
  const elapsed = Math.min(
    validity,
    Math.max(0, daysBetween(input.startsOn, input.today) - frozenSoFar)
  )
  const share =
    input.creditsTotal === null
      ? elapsed / validity
      : Math.min(1, input.creditsSpent / input.creditsTotal)
  // Whole minor units, rounded in the member's favour.
  const used = Math.floor(input.price * share)
  return {
    suggested: Math.max(0, input.paid - used),
    debtAfter: Math.max(0, used - input.paid),
  }
}

/**
 * What stays owed when a package closes. A manager's correction of the debt
 * holds: a reduced debt is never raised again, and an added amount is kept.
 */
export function owedAfterClosing(input: {
  /** The open debt, 0 when there is none. */
  openDebt: number
  price: number
  paid: number
  /** Unpaid use according to the price. */
  computed: number
}): number {
  const correction = input.openDebt - Math.max(0, input.price - input.paid)
  return correction > 0
    ? input.computed + correction
    : Math.min(input.computed, input.openDebt)
}
