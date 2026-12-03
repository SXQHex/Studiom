import type {
  EventDetail,
  EventPlace,
  StudioEvent,
} from "@workspace/contracts/schedule"
import { useTranslation } from "react-i18next"

import { formatMoney } from "@/lib/intl"

import { formatSessionTime } from "../api/format-session-time"
import { clockOf, dayLabel } from "../api/program-format"

/** The day an instant falls on at the center, as "2026-11-04" (ADR-008). */
export function centerDay(utc: Date | string, timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(
    typeof utc === "string" ? new Date(utc) : utc
  )
}

/** The places that still hold: not cancelled (target `act`). */
export function activeOf(places: readonly EventPlace[]) {
  return places.filter((p) => p.status === "active")
}

/** The event's facts as the desk words them: day, hours, place, fee and places. */
export function useEventText(
  detail: EventDetail,
  timeZone: string,
  roomName: string
) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const { event } = detail
  const money = (amountMinor: number) =>
    formatMoney({ amountMinor, currency: event.fee?.currency ?? "TRY" }, locale)
  return {
    locale,
    money,
    /** "Çar 4 Kas" (target `fdw`). */
    day: dayLabel(event.startsAt, timeZone, locale),
    /** "4 Kas" (target `fd`). */
    shortDay: `${formatSessionTime(event.startsAt, timeZone, locale, { day: "numeric" })} ${formatSessionTime(event.startsAt, timeZone, locale, { month: "short" })}`,
    year: formatSessionTime(event.startsAt, timeZone, locale, {
      year: "numeric",
    }),
    start: clockOf(event.startsAt, timeZone, locale),
    end: clockOf(event.endsAt, timeZone, locale),
    /** "Salon B", or "Dış mekan" (target `where`). */
    place: event.roomId === null ? t("events.outside") : roomName,
    /** "12", or "Sınırsız" (target `capT`). */
    capacity:
      event.capacity === null ? t("events.unlimited") : String(event.capacity),
    /** "Ücretsiz" or "₺450" (target `feeT`). */
    fee: event.fee === null ? t("events.free") : formatMoney(event.fee, locale),
    kind: (kind: StudioEvent["kind"]) =>
      kind === "practice"
        ? t("events.kind.practice")
        : t("events.kind.workshop"),
  }
}
export type EventText = ReturnType<typeof useEventText>
