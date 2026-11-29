import { createFileRoute } from "@tanstack/react-router"

import { CenterRoute } from "@/components/layouts/center-route"
import { WaitlistsPage } from "@/features/bookings/pages/waitlists-page"

export const Route = createFileRoute("/management/center/program/waitlists")({
  component: () => (
    <CenterRoute module="program" page="waitlists">
      {(scope) => <WaitlistsPage scope={scope} />}
    </CenterRoute>
  ),
})
