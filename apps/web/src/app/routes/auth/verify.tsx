import { createFileRoute } from "@tanstack/react-router"

import { VerifyPage } from "@/features/auth/pages/verify-page"
import { searchText } from "@/features/auth/api/search"

export const Route = createFileRoute("/auth/verify")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: searchText(search, "token"),
  }),
  component: VerifyPage,
})
