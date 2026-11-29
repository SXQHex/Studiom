import { createFileRoute } from "@tanstack/react-router"

import { SubscriptionsPage } from "@/features/subscriptions/pages/subscriptions-page"

export const Route = createFileRoute("/platform/subscriptions/subscriptions")({
  component: SubscriptionsPage,
})
