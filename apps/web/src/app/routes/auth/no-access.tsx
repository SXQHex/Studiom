import { createFileRoute } from "@tanstack/react-router"

import { NoAccessPage } from "@/features/auth/pages/no-access-page"

export const Route = createFileRoute("/auth/no-access")({
  component: NoAccessPage,
})
