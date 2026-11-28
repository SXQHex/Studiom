import { createFileRoute } from "@tanstack/react-router"

import { VerifyPage } from "@/shells/public/auth/verify-page"

export const Route = createFileRoute("/auth/verify")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search["token"] === "string" ? search["token"] : "",
  }),
  component: VerifyPage,
})
