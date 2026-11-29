import type { Money } from "@workspace/contracts/primitives"

/** An amount in its own currency; whole units, since plan prices have no cents. */
export function formatMoney(money: Money, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: money.currency,
    maximumFractionDigits: 0,
  }).format(money.amountMinor / 100)
}

/** A calendar day of an instant, for record dates such as "opened on". */
export function formatDay(utc: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
    new Date(utc)
  )
}

const dayMs = 24 * 60 * 60 * 1000

/** Whole days from `now` until an instant; a part of a day counts as a day. */
export function daysUntil(utc: string, now: Date): number {
  return Math.ceil((Date.parse(utc) - now.getTime()) / dayMs)
}

/** "in 9 days", "tomorrow", "2 days ago" in the given language. */
export function formatDaysFromNow(days: number, locale: string): string {
  return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(
    days,
    "day"
  )
}
