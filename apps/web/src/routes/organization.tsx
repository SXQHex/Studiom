import { createFileRoute } from "@tanstack/react-router"

import { lazyLoadShell } from "@/app-shell/lazy-load-shell"
import { OrganizationShell } from "@/app-shell/shell-routes"

export const Route = createFileRoute("/organization")({
  loader: ({ context }) => lazyLoadShell("organization", context.queryClient),
  component: OrganizationShell,
})
