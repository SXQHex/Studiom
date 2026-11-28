import { createFileRoute } from "@tanstack/react-router"

import { OrganizationPage } from "@/app-shell/shell-routes"

export const Route = createFileRoute("/organization/$group/$module/$page")({
  component: OrganizationPage,
})
