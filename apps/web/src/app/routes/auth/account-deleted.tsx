import { createFileRoute } from "@tanstack/react-router"

import { AccountDeletedPage } from "@/features/auth/pages/account-deleted-page"

export const Route = createFileRoute("/auth/account-deleted")({
  component: AccountDeletedPage,
})
