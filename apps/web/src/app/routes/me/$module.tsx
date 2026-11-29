import { createFileRoute } from "@tanstack/react-router"

import { MePage } from "@/components/layouts/shell-routes"

export const Route = createFileRoute("/me/$module")({ component: MePage })
