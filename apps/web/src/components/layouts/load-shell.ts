import type { QueryClient } from "@tanstack/react-query"
import { redirect } from "@tanstack/react-router"

import { currentSessionQuery } from "@/features/bindings/api/queries"
import {
  workspacesOf,
  type Workspace,
} from "@/features/bindings/api/workspaces"
import type { ModuleContext } from "@/features/capabilities/api/modules"
import { capabilitiesQuery } from "@/features/capabilities/api/queries"
import {
  centersQuery,
  organizationsQuery,
} from "@/features/organizations/api/queries"

import { shellBindings, shellOf, type Shell } from "./navigation"

/** What a shell needs before it can draw its menus. */
export async function loadShell(shell: Shell, queryClient: QueryClient) {
  const session = await queryClient.ensureQueryData(currentSessionQuery)
  if (!session) {
    // TanStack Router's redirect is thrown, not returned.
    throw redirect({ to: "/auth/login" })
  }
  const { person, bindings } = session
  if (bindings.length === 0) throw redirect({ to: "/auth/no-access" })
  const selection = shellBindings(shell, bindings)
  // The Platform shell asks for the second factor again (ADR-001).
  if (shell === "platform" && selection && !session.platformVerified) {
    throw redirect({ to: "/auth/step-up" })
  }
  const personName = `${person.firstName} ${person.lastName}`
  const context: ModuleContext = { bindings }
  const tenant =
    shell === "management" &&
    selection?.active &&
    "organizationId" in selection.active
      ? selection.active.organizationId
      : null
  // Ben is open to every account; one binding needs no switcher (ADR-001).
  const held = new Set<Shell>([...bindings.map(shellOf), "me"])
  const shells =
    bindings.length > 1
      ? (["platform", "management", "me"] as const).filter((s) => held.has(s))
      : []
  const noWorkspaces: Workspace[] = []
  const base = {
    selection,
    context,
    shells,
    centerName: null,
    workspaces: noWorkspaces,
    activeBindingId: null,
  }
  if (tenant === null) return { ...base, subtitle: personName }

  const [capabilities, centers, organizations] = await Promise.all([
    queryClient.ensureQueryData(capabilitiesQuery(tenant)),
    // Only refinements: without them the menus still work.
    queryClient.ensureQueryData(centersQuery(tenant)).catch(() => null),
    queryClient.ensureQueryData(organizationsQuery).catch(() => null),
  ])
  context.capabilities = capabilities
  if (centers) {
    context.centerCount = centers.items.filter(
      (c) => c.status === "active"
    ).length
  }
  const organization = organizations?.items.find((o) => o.id === tenant)
  const activeCenters = centers?.items.filter((c) => c.status === "active")
  const centerId = selection?.groups.center
  const centerName =
    (centerId && "centerId" in centerId
      ? activeCenters?.find((c) => c.id === centerId.centerId)?.name
      : activeCenters?.length === 1
        ? activeCenters[0]?.name
        : undefined) ?? null
  // Every organization of the person, for the switcher; only a refinement like the above.
  const organizationIds = new Set(
    bindings.flatMap((b) =>
      shellOf(b) === "management" && "organizationId" in b
        ? b.organizationId
        : []
    )
  )
  const lists = await Promise.all(
    [...organizationIds].map((id) =>
      queryClient.ensureQueryData(centersQuery(id)).catch(() => null)
    )
  )
  const workspaces = workspacesOf(
    bindings,
    organizations?.items ?? [],
    lists.flatMap((list) =>
      (list?.items ?? []).filter((c) => c.status === "active")
    )
  )
  return {
    ...base,
    workspaces,
    activeBindingId: centerId?.id ?? selection?.active?.id ?? null,
    centerName,
    subtitle: organization?.name ?? personName,
  }
}

export type ShellData = Awaited<ReturnType<typeof loadShell>>
