import { createFileRoute } from "@tanstack/react-router"

import { AnnouncementsPage } from "@/features/support/pages/announcements-page"

export const Route = createFileRoute("/platform/support/announcements")({
  component: AnnouncementsPage,
})
