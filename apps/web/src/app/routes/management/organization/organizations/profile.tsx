import { createFileRoute } from "@tanstack/react-router"

import { ProfilePage } from "@/features/organizations/pages/profile-page"

export const Route = createFileRoute(
  "/management/organization/organizations/profile"
)({
  component: ProfilePage,
})
