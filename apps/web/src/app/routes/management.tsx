import { createFileRoute } from "@tanstack/react-router"

import { lazyLoadShell } from "@/components/layouts/lazy-load-shell"
import { ManagementShell } from "@/components/layouts/shell-routes"

export const Route = createFileRoute("/management")({
  loader: ({ context }) => lazyLoadShell("management", context.queryClient),
  component: ManagementShell,
})
