import { createFileRoute } from "@tanstack/react-router"

import { NoAccessPage } from "@/shells/public/auth/no-access-page"

export const Route = createFileRoute("/auth/no-access")({
  component: NoAccessPage,
})
