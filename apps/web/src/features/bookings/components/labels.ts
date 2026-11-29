import type { BookingStatus, DanceRole } from "@workspace/contracts/schedule"
import { useTranslation } from "react-i18next"

/** Booking words the session parts share. */
export function useBookingLabels() {
  const { t } = useTranslation("center")
  const status: Record<BookingStatus, string> = {
    booked: t("booking.status.booked"),
    waitlisted: t("booking.status.waitlisted"),
    cancelled: t("booking.status.cancelled"),
    late_cancelled: t("booking.status.late_cancelled"),
    attended: t("booking.status.attended"),
    no_show: t("booking.status.no_show"),
  }
  const role: Record<DanceRole, string> = {
    leader: t("booking.role.leader"),
    follower: t("booking.role.follower"),
  }
  return { status, role }
}
