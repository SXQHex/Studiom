import { createFileRoute } from "@tanstack/react-router"

import { InviteExpiredPage } from "@/features/auth/pages/invite-expired-page"

export const Route = createFileRoute("/auth/invite-expired")({
  component: InviteExpiredPage,
})
