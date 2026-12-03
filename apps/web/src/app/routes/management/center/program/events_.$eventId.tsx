import { createFileRoute, useParams } from "@tanstack/react-router"

import { CenterRoute } from "@/components/layouts/center-route"
import { EventPage } from "@/features/sessions/pages/event-page"

export const Route = createFileRoute(
  "/management/center/program/events_/$eventId"
)({
  component: function EventRoute() {
    const { eventId } = useParams({
      // Not Route.useParams(): that would pull this route back into the first load.
      from: "/management/center/program/events_/$eventId",
    })
    return (
      <CenterRoute module="program" page="events">
        {(scope) => <EventPage scope={scope} eventId={eventId} />}
      </CenterRoute>
    )
  },
})
