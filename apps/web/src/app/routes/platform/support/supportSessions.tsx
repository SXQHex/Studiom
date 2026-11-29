import { createFileRoute } from "@tanstack/react-router"

import { SupportSessionsPage } from "@/features/support/pages/support-sessions-page"

export const Route = createFileRoute("/platform/support/supportSessions")({
  component: SupportSessionsPage,
})
