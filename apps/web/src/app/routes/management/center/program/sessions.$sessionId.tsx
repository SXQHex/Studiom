import { createFileRoute, useParams } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { CenterRoute } from "@/components/layouts/center-route"
import { SessionBookings } from "@/features/bookings/pages/session-bookings"
import { SessionPage } from "@/features/sessions/pages/session-page"

export const Route = createFileRoute(
  "/management/center/program/sessions/$sessionId"
)({
  component: function CenterSessionRoute() {
    const { sessionId } = useParams({
      // Not Route.useParams(): that would pull this route back into the first load.
      from: "/management/center/program/sessions/$sessionId",
    })
    const { t } = useTranslation("nav")
    return (
      <CenterRoute module="program" page="calendar">
        {({ center, binding, isManager }) => (
          <SessionPage
            sessionId={sessionId}
            center={center}
            back={{
              href: "/management/center/program/calendar",
              label: t("center.program.pages.calendar"),
            }}
            canManage={isManager || binding.modules.includes("program")}
          >
            {(detail) => (
              <SessionBookings detail={detail} center={center} mode="center" />
            )}
          </SessionPage>
        )}
      </CenterRoute>
    )
  },
})
