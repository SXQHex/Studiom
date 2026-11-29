import { createFileRoute } from "@tanstack/react-router"

import { AuditPage } from "@/features/system/pages/audit-page"

export const Route = createFileRoute("/platform/system/audit")({
  component: AuditPage,
})
