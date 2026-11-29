import { createFileRoute } from "@tanstack/react-router"

import { CenterRoute } from "@/components/layouts/center-route"
import { InboxPage } from "@/features/inbox/pages/inbox-page"

export const Route = createFileRoute("/management/center/people/inbox")({
  component: () => (
    <CenterRoute module="people" page="inbox">
      {(scope) => <InboxPage scope={scope} />}
    </CenterRoute>
  ),
})
