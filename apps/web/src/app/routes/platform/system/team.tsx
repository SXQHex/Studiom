import { createFileRoute } from "@tanstack/react-router"

import { TeamPage } from "@/features/system/pages/team-page"

export const Route = createFileRoute("/platform/system/team")({
  component: TeamPage,
})
