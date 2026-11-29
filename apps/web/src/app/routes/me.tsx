import { createFileRoute } from "@tanstack/react-router"

import { lazyLoadShell } from "@/components/layouts/lazy-load-shell"
import { MeShell } from "@/components/layouts/shell-routes"

export const Route = createFileRoute("/me")({
  loader: ({ context }) => lazyLoadShell("me", context.queryClient),
  component: MeShell,
})
