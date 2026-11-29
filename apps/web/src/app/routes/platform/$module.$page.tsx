import { createFileRoute } from "@tanstack/react-router"

import { PlatformPage } from "@/components/layouts/shell-routes"

export const Route = createFileRoute("/platform/$module/$page")({
  component: PlatformPage,
})
