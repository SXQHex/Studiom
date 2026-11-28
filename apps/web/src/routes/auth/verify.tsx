import { createFileRoute } from "@tanstack/react-router"

import { VerifyPage } from "@/shells/public/auth/verify-page"
import { searchText } from "@/shells/public/auth/search"

export const Route = createFileRoute("/auth/verify")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: searchText(search, "token"),
  }),
  component: VerifyPage,
})
