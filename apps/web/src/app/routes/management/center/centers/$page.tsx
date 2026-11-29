import { createFileRoute, getRouteApi, useParams } from "@tanstack/react-router"
import { lazy, Suspense, type ComponentType } from "react"
import { useTranslation } from "react-i18next"

import { LoadingState } from "@workspace/ui/components/loading-state"

import {
  CenterRoute,
  type CenterScope,
} from "@/components/layouts/center-route"
import { ShellPage } from "@/components/layouts/shell-layout"

const management = getRouteApi("/management")

const pages: Partial<Record<string, ComponentType<{ scope: CenterScope }>>> = {
  reports: lazy(async () => ({
    default: (await import("@/features/oversight/pages/center-reports-page"))
      .CenterReportsPage,
  })),
  audit: lazy(async () => ({
    default: (await import("@/features/oversight/pages/center-audit-page"))
      .CenterAuditPage,
  })),
}

/** Merkez › Merkez: one route for the drawn pages (T35); the rest fall back. */
export const Route = createFileRoute("/management/center/centers/$page")({
  component: function CentersRoute() {
    const { t } = useTranslation("common")
    const data = management.useLoaderData()
    const { page } = useParams({
      // Not Route.useParams(): that would pull this route back into the first load.
      from: "/management/center/centers/$page",
    })
    const Page = Object.hasOwn(pages, page) ? pages[page] : undefined
    if (!Page) {
      return (
        <ShellPage
          data={data}
          address={{ group: "center", module: "centers", page }}
        />
      )
    }
    return (
      <CenterRoute module="centers" page={page}>
        {(scope) => (
          <Suspense fallback={<LoadingState label={t("loading.label")} />}>
            <Page scope={scope} />
          </Suspense>
        )}
      </CenterRoute>
    )
  },
})
