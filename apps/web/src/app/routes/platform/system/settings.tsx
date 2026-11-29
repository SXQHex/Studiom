import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/features/system/pages/settings-page"

export const Route = createFileRoute("/platform/system/settings")({
  component: SettingsPage,
})
