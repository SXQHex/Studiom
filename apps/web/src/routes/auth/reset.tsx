import { createFileRoute } from "@tanstack/react-router"

import { ResetPage } from "@/shells/public/auth/reset-page"
import { searchText } from "@/shells/public/auth/search"

export const Route = createFileRoute("/auth/reset")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: searchText(search, "token"),
  }),
  component: ResetPage,
})
