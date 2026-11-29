import type { Person } from "@workspace/contracts/person"
import type { BookingStatus } from "@workspace/contracts/schedule"
import { useTranslation } from "react-i18next"

/** People words written out, so the key extractor sees every one. */
export function usePeopleLabels() {
  const { t } = useTranslation("center")
  const account: Record<Person["accountStatus"], string> = {
    active: t("people.account.active"),
    invited: t("people.account.invited"),
    none: t("people.account.none"),
  }
  const filter = {
    all: t("members.filters.all"),
    active: t("members.filters.active"),
    invited: t("members.filters.invited"),
    none: t("members.filters.none"),
  } as const
  const booking: Record<BookingStatus, string> = {
    booked: t("booking.status.booked"),
    waitlisted: t("booking.status.waitlisted"),
    cancelled: t("booking.status.cancelled"),
    late_cancelled: t("booking.status.late_cancelled"),
    attended: t("booking.status.attended"),
    no_show: t("booking.status.no_show"),
  }
  return { account, filter, booking }
}
