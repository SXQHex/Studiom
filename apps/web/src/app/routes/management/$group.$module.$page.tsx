import { createFileRoute } from "@tanstack/react-router"

import { ManagementPage } from "@/components/layouts/shell-routes"

export const Route = createFileRoute("/management/$group/$module/$page")({
  component: ManagementPage,
})
