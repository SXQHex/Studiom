import { createFileRoute, useParams } from "@tanstack/react-router"
import { lazy } from "react"

import { ManagementDrawnPages } from "@/components/layouts/drawn-page"

const pages = {
  exceptions: lazy(async () => ({
    default: (await import("@/features/oversight/pages/exceptions-page"))
      .ExceptionsPage,
  })),
  people: lazy(async () => ({
    default: (await import("@/features/people/pages/oversight-people-page"))
      .OversightPeoplePage,
  })),
  calendar: lazy(async () => ({
    default: (await import("@/features/sessions/pages/oversight-calendar-page"))
      .OversightCalendarPage,
  })),
  bookings: lazy(async () => ({
    default: (await import("@/features/bookings/pages/oversight-bookings-page"))
      .OversightBookingsPage,
  })),
  finance: lazy(async () => ({
    default: (await import("@/features/finance/pages/oversight-finance-page"))
      .OversightFinancePage,
  })),
  reports: lazy(async () => ({
    default: (await import("@/features/oversight/pages/reports-page"))
      .ReportsPage,
  })),
  audit: lazy(async () => ({
    default: (await import("@/features/oversight/pages/audit-page")).AuditPage,
  })),
}

/**
 * Organizasyon › Gözetim: one route for the drawn pages (T33–T35). Its search
 * (`?center=`, `?person=`) is read by the pages, not validated here, so the
 * first load stays inside its budget.
 */
export const Route = createFileRoute(
  "/management/organization/oversight/$page"
)({
  component: function OversightRoute() {
    const { page } = useParams({
      // Not Route.useParams(): that would pull this route back into the first load.
      from: "/management/organization/oversight/$page",
    })
    return <ManagementDrawnPages module="oversight" page={page} pages={pages} />
  },
})
