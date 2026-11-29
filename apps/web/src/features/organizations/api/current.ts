import { getRouteApi } from "@tanstack/react-router"
import type { Capabilities, PlanFeature } from "@workspace/contracts/plan"

import { can } from "@/features/capabilities/api/capabilities"

const management = getRouteApi("/management")

export interface CurrentOrganization {
  organizationId: string
  role: "owner" | "org_manager"
  /** Owner-only actions are drawn for the owner alone (ADR-003); the backend checks again. */
  isOwner: boolean
  personId: string
  capabilities: Capabilities | undefined
  can: (feature: PlanFeature) => boolean
}

/**
 * The organization the Yönetim shell's Organizasyon group works on. Only
 * called inside `ManagementDrawnPage`, which opens for an organization binding.
 */
export function useCurrentOrganization(): CurrentOrganization {
  const { selection, context } = management.useLoaderData()
  const binding = selection?.groups.organization
  if (binding?.scope !== "organization") {
    throw new Error("The Organizasyon group needs an organization binding.")
  }
  const { capabilities } = context
  return {
    organizationId: binding.organizationId,
    role: binding.role,
    isOwner: binding.role === "owner",
    personId: binding.personId,
    capabilities,
    can: (feature) => capabilities !== undefined && can(capabilities, feature),
  }
}
