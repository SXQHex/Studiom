import { createFileRoute } from "@tanstack/react-router"

import { SignupPage } from "@/features/auth/pages/signup-page"
import { searchText } from "@/features/auth/api/search"

export const Route = createFileRoute("/auth/signup")({
  // The token of the invitation this account is opened for (ADR-028).
  validateSearch: (search: Record<string, unknown>): { invite?: string } => {
    const invite = searchText(search, "invite")
    return invite === "" ? {} : { invite }
  },
  component: SignupPage,
})
