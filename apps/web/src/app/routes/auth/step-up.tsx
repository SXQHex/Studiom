import { createFileRoute } from "@tanstack/react-router"

import { StepUpPage } from "@/features/auth/pages/step-up-page"

export const Route = createFileRoute("/auth/step-up")({
  component: StepUpPage,
})
