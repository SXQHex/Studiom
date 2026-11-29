import { createFileRoute } from "@tanstack/react-router"

import { HelpPage } from "@/features/help/pages/help-page"

export const Route = createFileRoute("/platform/help")({ component: HelpPage })
