import { createFileRoute } from "@tanstack/react-router"

import { InvitePage } from "@/shells/public/auth/invite-page"
import { searchText } from "@/shells/public/auth/search"

export const Route = createFileRoute("/auth/invite")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: searchText(search, "token"),
  }),
  component: InvitePage,
})
