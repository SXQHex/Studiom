import { createFileRoute } from "@tanstack/react-router"

import { TicketsPage } from "@/features/support/pages/tickets-page"

export const Route = createFileRoute("/platform/support/tickets")({
  component: TicketsPage,
})
