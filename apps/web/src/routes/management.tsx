import { createFileRoute } from "@tanstack/react-router"

import { lazyLoadShell } from "@/app-shell/lazy-load-shell"
import { ManagementShell } from "@/app-shell/shell-routes"

export const Route = createFileRoute("/management")({
  loader: ({ context }) => lazyLoadShell("management", context.queryClient),
  component: ManagementShell,
})
