import { createFileRoute, useParams } from "@tanstack/react-router"
import { lazy } from "react"

import { ManagementDrawnPages } from "@/components/layouts/drawn-page"

const pages = {
  disciplines: lazy(async () => ({
    default: (await import("@/features/definitions/pages/disciplines-page"))
      .DisciplinesPage,
  })),
  packages: lazy(async () => ({
    default: (await import("@/features/packages/pages/package-templates-page"))
      .PackageTemplatesPage,
  })),
  workSchedule: lazy(async () => ({
    default: (await import("@/features/definitions/pages/work-schedule-page"))
      .WorkSchedulePage,
  })),
  templates: lazy(async () => ({
    default: (await import("@/features/definitions/pages/templates-page"))
      .TemplatesPage,
  })),
  documents: lazy(async () => ({
    default: (await import("@/features/definitions/pages/documents-page"))
      .DocumentsPage,
  })),
  policies: lazy(async () => ({
    default: (await import("@/features/definitions/pages/policies-page"))
      .PoliciesPage,
  })),
}

/** Organizasyon › Tanımlar: one route for the drawn pages (T30–T32). */
export const Route = createFileRoute(
  "/management/organization/definitions/$page"
)({
  component: function DefinitionsRoute() {
    const { page } = useParams({
      // Not Route.useParams(): that would pull this route back into the first load.
      from: "/management/organization/definitions/$page",
    })
    return (
      <ManagementDrawnPages module="definitions" page={page} pages={pages} />
    )
  },
})
