import { createFileRoute } from "@tanstack/react-router"

import { TemplatesPage } from "@/features/definitions/pages/templates-page"

export const Route = createFileRoute(
  "/management/organization/definitions/templates"
)({
  component: TemplatesPage,
})
