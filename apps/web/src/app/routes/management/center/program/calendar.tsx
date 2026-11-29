import { createFileRoute } from "@tanstack/react-router"

import { CenterRoute } from "@/components/layouts/center-route"
import { CalendarPage } from "@/features/sessions/pages/calendar-page"

export const Route = createFileRoute("/management/center/program/calendar")({
  component: () => (
    <CenterRoute module="program" page="calendar">
      {(scope) => <CalendarPage scope={scope} />}
    </CenterRoute>
  ),
})
