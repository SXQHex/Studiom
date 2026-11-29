import { createFileRoute, useParams } from "@tanstack/react-router"
import { lazy } from "react"

import { ManagementDrawnPages } from "@/components/layouts/drawn-page"

const pages = {
  overview: lazy(async () => ({
    default: (await import("@/features/organizations/pages/overview-page"))
      .OverviewPage,
  })),
  profile: lazy(async () => ({
    default: (await import("@/features/organizations/pages/profile-page"))
      .ProfilePage,
  })),
  centers: lazy(async () => ({
    default: (await import("@/features/organizations/pages/centers-page"))
      .CentersPage,
  })),
  applications: lazy(async () => ({
    default: (await import("@/features/organizations/pages/applications-page"))
      .ApplicationsPage,
  })),
  team: lazy(async () => ({
    default: (await import("@/features/organizations/pages/team-page"))
      .TeamPage,
  })),
  security: lazy(async () => ({
    default: (await import("@/features/organizations/pages/security-page"))
      .SecurityPage,
  })),
  billing: lazy(async () => ({
    default: (await import("@/features/organizations/pages/billing-page"))
      .BillingPage,
  })),
  ownership: lazy(async () => ({
    default: (await import("@/features/organizations/pages/ownership-page"))
      .OwnershipPage,
  })),
}

/** Organizasyon › Organizasyon: one route for the drawn pages (T36–T38, T41). */
export const Route = createFileRoute(
  "/management/organization/organizations/$page"
)({
  component: function OrganizationsRoute() {
    const { page } = useParams({
      // Not Route.useParams(): that would pull this route back into the first load.
      from: "/management/organization/organizations/$page",
    })
    return (
      <ManagementDrawnPages module="organizations" page={page} pages={pages} />
    )
  },
})
