import { createFileRoute } from "@tanstack/react-router"

import { CenterRoute } from "@/components/layouts/center-route"
import { MembersPage } from "@/features/people/pages/members-page"

export const Route = createFileRoute("/management/center/people/members")({
  component: () => (
    <CenterRoute module="people" page="members">
      {(scope) => <MembersPage scope={scope} />}
    </CenterRoute>
  ),
})
