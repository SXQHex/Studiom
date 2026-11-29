import { createFileRoute } from "@tanstack/react-router"

import { MfaPage } from "@/features/auth/pages/mfa-page"
import { searchText } from "@/features/auth/api/search"

export const Route = createFileRoute("/auth/mfa")({
  validateSearch: (search: Record<string, unknown>) => ({
    challenge: searchText(search, "challenge"),
    invite: searchText(search, "invite"),
  }),
  component: MfaPage,
})
