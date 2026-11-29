import { createFileRoute } from "@tanstack/react-router"

import { InvitePage } from "@/features/auth/pages/invite-page"
import { searchText } from "@/features/auth/api/search"

export const Route = createFileRoute("/auth/invite")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: searchText(search, "token"),
  }),
  component: InvitePage,
})
