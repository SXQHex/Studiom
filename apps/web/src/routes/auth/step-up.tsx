import { createFileRoute } from "@tanstack/react-router"

import { StepUpPage } from "@/shells/public/auth/step-up-page"

export const Route = createFileRoute("/auth/step-up")({
  component: StepUpPage,
})
