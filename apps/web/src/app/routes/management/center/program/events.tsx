import { createFileRoute } from "@tanstack/react-router"

import { CenterRoute } from "@/components/layouts/center-route"
import { EventsPage } from "@/features/sessions/pages/events-page"

export const Route = createFileRoute("/management/center/program/events")({
  component: () => (
    <CenterRoute module="program" page="events">
      {(scope) => <EventsPage scope={scope} />}
    </CenterRoute>
  ),
})
