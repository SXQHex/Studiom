import { createFileRoute, useParams } from "@tanstack/react-router"

import { CenterRoute } from "@/components/layouts/center-route"
import { SessionPage } from "@/features/sessions/pages/session-page"

export const Route = createFileRoute(
  "/management/center/program/sessions/$sessionId"
)({
  component: function CenterSessionRoute() {
    const { sessionId } = useParams({
      // Not Route.useParams(): that would pull this route back into the first load.
      from: "/management/center/program/sessions/$sessionId",
    })
    return (
      <CenterRoute module="program" page="calendar">
        {({ center, binding, isManager }) => (
          <SessionPage
            sessionId={sessionId}
            center={center}
            backHref="/management/center/program/calendar"
            canManage={isManager || binding.modules.includes("program")}
            canCorrect={isManager}
          />
        )}
      </CenterRoute>
    )
  },
})
