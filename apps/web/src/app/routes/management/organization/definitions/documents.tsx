import { createFileRoute } from "@tanstack/react-router"

import { DocumentsPage } from "@/features/definitions/pages/documents-page"

export const Route = createFileRoute(
  "/management/organization/definitions/documents"
)({
  component: DocumentsPage,
})
