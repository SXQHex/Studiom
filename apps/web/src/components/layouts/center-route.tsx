import { useQuery } from "@tanstack/react-query"
import { getRouteApi } from "@tanstack/react-router"
import type { Center } from "@workspace/contracts/organization"
import type { Binding } from "@workspace/contracts/person"
import type { ReactNode } from "react"

import { centersQuery } from "@/features/organizations/api/queries"

import { shellPageAccess } from "./navigation"
import { QueryState } from "./query-state"
import { ShellPage } from "./shell-layout"

const management = getRouteApi("/management")

/** The center a drawn Yönetim › Merkez page works in. */
export interface CenterScope {
  organizationId: string
  center: Center
  binding: Extract<Binding, { scope: "center" }>
  /** A center manager; staff only open the modules their manager chose. */
  isManager: boolean
}

/**
 * A drawn Merkez page behind the same gate as the dynamic route: it opens only
 * when the menu would open it, otherwise it shows forbidden, out of plan or not
 * found the same way (ADR-002).
 */
export function CenterRoute({
  module,
  page,
  children,
}: {
  module: string
  page: string
  children: (scope: CenterScope) => ReactNode
}) {
  const data = management.useLoaderData()
  const address = { group: "center" as const, module, page }
  const binding = data.selection?.groups.center
  const organizationId =
    binding?.scope === "center" ? binding.organizationId : ""
  const centers = useQuery({
    ...centersQuery(organizationId),
    enabled: organizationId !== "",
  })
  const open =
    data.selection !== null &&
    shellPageAccess(data.selection, data.context, address) === "open"

  if (!open || binding?.scope !== "center") {
    return <ShellPage data={data} address={address} />
  }
  return (
    <QueryState query={centers}>
      {({ items }) => {
        const center = items.find((c) => c.id === binding.centerId)
        if (!center) return <ShellPage data={data} address={address} />
        return children({
          organizationId,
          center,
          binding,
          isManager: binding.role === "center_manager",
        })
      }}
    </QueryState>
  )
}
