import { createFileRoute } from "@tanstack/react-router"

import { ForgotPage } from "@/shells/public/auth/forgot-page"

export const Route = createFileRoute("/auth/forgot")({
  component: ForgotPage,
})
