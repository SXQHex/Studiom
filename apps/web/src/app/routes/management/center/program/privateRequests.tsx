import { createFileRoute } from "@tanstack/react-router"

import { CenterRoute } from "@/components/layouts/center-route"
import { PrivateRequestsPage } from "@/features/sessions/pages/private-requests-page"

export const Route = createFileRoute(
  "/management/center/program/privateRequests"
)({
  component: () => (
    <CenterRoute module="program" page="privateRequests">
      {(scope) => <PrivateRequestsPage scope={scope} />}
    </CenterRoute>
  ),
})
