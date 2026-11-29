import { createFileRoute } from "@tanstack/react-router"

import { BillingPage } from "@/features/organizations/pages/billing-page"

export const Route = createFileRoute(
  "/management/organization/organizations/billing"
)({
  component: BillingPage,
})
