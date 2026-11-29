import { createFileRoute } from "@tanstack/react-router"

import { CenterRoute } from "@/components/layouts/center-route"
import { TodayPage } from "@/features/sessions/pages/today-page"

export const Route = createFileRoute("/management/center/today/today")({
  component: () => (
    <CenterRoute module="today" page="today">
      {(scope) => <TodayPage scope={scope} />}
    </CenterRoute>
  ),
})
