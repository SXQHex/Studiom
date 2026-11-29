import { createFileRoute } from "@tanstack/react-router"

import { PlansPage } from "@/features/subscriptions/pages/plans-page"

export const Route = createFileRoute("/platform/subscriptions/plans")({
  component: PlansPage,
})
