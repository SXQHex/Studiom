import { createFileRoute } from "@tanstack/react-router"

import { MfaPage } from "@/shells/public/auth/mfa-page"
import { searchText } from "@/shells/public/auth/search"

export const Route = createFileRoute("/auth/mfa")({
  validateSearch: (search: Record<string, unknown>) => ({
    challenge: searchText(search, "challenge"),
  }),
  component: MfaPage,
})
