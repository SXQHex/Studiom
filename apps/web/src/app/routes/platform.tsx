import { createFileRoute } from "@tanstack/react-router"

import { lazyLoadShell } from "@/components/layouts/lazy-load-shell"
import { PlatformShell } from "@/components/layouts/shell-routes"

export const Route = createFileRoute("/platform")({
  loader: ({ context }) => lazyLoadShell("platform", context.queryClient),
  component: PlatformShell,
})
