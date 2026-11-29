import { createFileRoute } from "@tanstack/react-router"

import { DisciplinesPage } from "@/features/definitions/pages/disciplines-page"

export const Route = createFileRoute(
  "/management/organization/definitions/disciplines"
)({
  component: DisciplinesPage,
})
