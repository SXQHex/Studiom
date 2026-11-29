import { createFileRoute } from "@tanstack/react-router"

import { LoginPage } from "@/features/auth/pages/login-page"
import { searchText } from "@/features/auth/api/search"

export const Route = createFileRoute("/auth/login")({
  // The token of an invitation that an existing account signs in to accept.
  validateSearch: (search: Record<string, unknown>): { invite?: string } => {
    const invite = searchText(search, "invite")
    return invite === "" ? {} : { invite }
  },
  component: LoginPage,
})
