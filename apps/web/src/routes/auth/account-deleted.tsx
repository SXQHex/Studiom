import { createFileRoute } from "@tanstack/react-router"

import { AccountDeletedPage } from "@/shells/public/auth/account-deleted-page"

export const Route = createFileRoute("/auth/account-deleted")({
  component: AccountDeletedPage,
})
