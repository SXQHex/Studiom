import { createFileRoute } from "@tanstack/react-router"

import { HelpPage } from "@/features/help/pages/help-page"

export const Route = createFileRoute("/management/help")({
  component: HelpPage,
})
