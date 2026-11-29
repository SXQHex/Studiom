import { createFileRoute } from "@tanstack/react-router"

import { TeamPage } from "@/features/organizations/pages/team-page"

export const Route = createFileRoute(
  "/management/organization/organizations/team"
)({
  component: TeamPage,
})
