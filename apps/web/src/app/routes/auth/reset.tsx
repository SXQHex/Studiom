import { createFileRoute } from "@tanstack/react-router"

import { ResetPage } from "@/features/auth/pages/reset-page"
import { searchText } from "@/features/auth/api/search"

export const Route = createFileRoute("/auth/reset")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: searchText(search, "token"),
  }),
  component: ResetPage,
})
