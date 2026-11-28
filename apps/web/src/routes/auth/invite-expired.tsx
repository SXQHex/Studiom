import { createFileRoute } from "@tanstack/react-router"

import { InviteExpiredPage } from "@/shells/public/auth/invite-expired-page"

export const Route = createFileRoute("/auth/invite-expired")({
  component: InviteExpiredPage,
})
