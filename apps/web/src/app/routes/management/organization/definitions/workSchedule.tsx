import { createFileRoute } from "@tanstack/react-router"

import { WorkSchedulePage } from "@/features/definitions/pages/work-schedule-page"

export const Route = createFileRoute(
  "/management/organization/definitions/workSchedule"
)({
  component: WorkSchedulePage,
})
