import { createFileRoute, useParams } from "@tanstack/react-router"

import { CenterRoute } from "@/components/layouts/center-route"
import { MemberPage } from "@/features/people/pages/member-page"

export const Route = createFileRoute(
  "/management/center/people/members_/$personId"
)({
  component: function MemberRoute() {
    const { personId } = useParams({
      // Not Route.useParams(): that would pull this route back into the first load.
      from: "/management/center/people/members_/$personId",
    })
    return (
      <CenterRoute module="people" page="members">
        {(scope) => <MemberPage scope={scope} personId={personId} />}
      </CenterRoute>
    )
  },
})
