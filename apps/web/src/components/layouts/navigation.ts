import type { Binding } from "@workspace/contracts/person"

import { lastUsedBinding } from "@/features/bindings/api/last-binding"
import {
  pageAccess,
  unboundModules,
  visibleModules,
  type ModuleContext,
  type ModuleGroup,
  type PageAccess,
  type VisibleModule,
} from "@/features/capabilities/api/modules"

/** The three signed-in shells (ADR-001). */
export type Shell = "platform" | "management" | "me"

const shellOfScope = {
  platform: "platform",
  organization: "management",
  center: "management",
  instructor: "me",
  member: "me",
} as const satisfies Record<Binding["scope"], Shell>

export function shellOf(binding: Binding): Shell {
  return shellOfScope[binding.scope]
}

/** The bindings one shell works with: the active one first, then its companions. */
export interface ShellBindings {
  /** Null in the Me shell of someone who has no binding yet. */
  active: Binding | null
  /** In the management shell, one binding per group of the active organization. */
  groups: Partial<Record<ModuleGroup, Binding>>
}

/**
 * Picks the bindings of a shell: the one used last if it belongs there, else the
 * first. The management shell is one tenant (ADR-001), so both groups come from
 * the same organization. Null when the shell is closed to the person; the Me shell is open
 * to every account (ADR-022).
 */
export function shellBindings(
  shell: Shell,
  bindings: readonly Binding[],
  last: Binding | null = lastUsedBinding(bindings)
): ShellBindings | null {
  const own = bindings.filter(
    (b) => b.status === "active" && shellOf(b) === shell
  )
  const active = own.find((b) => b.id === last?.id) ?? own[0]
  if (!active) {
    return shell === "me" ? { active: null, groups: {} } : null
  }
  if (shell !== "management") {
    return { active, groups: { [shell]: active } }
  }
  const organizationId =
    "organizationId" in active ? active.organizationId : undefined
  const inTenant = [active, ...own].filter(
    (b) => "organizationId" in b && b.organizationId === organizationId
  )
  const groups: ShellBindings["groups"] = {}
  const center = inTenant.find((b) => b.scope === "center")
  const organization = inTenant.find((b) => b.scope === "organization")
  if (center) groups.center = center
  if (organization) groups.organization = organization
  return { active, groups }
}

export interface NavModule extends VisibleModule {
  group: ModuleGroup
}

const groupOrder: readonly ModuleGroup[] = [
  "platform",
  "center",
  "organization",
  "me",
]

/** Every module the shell's bindings open, in menu order. */
export function shellModules(
  selection: ShellBindings,
  context: ModuleContext
): NavModule[] {
  if (selection.active === null) {
    return unboundModules().map(({ id, pages }) => ({
      id,
      pages,
      group: "me" as const,
    }))
  }
  return groupOrder.flatMap((group) => {
    const binding = selection.groups[group]
    if (!binding) return []
    return visibleModules(binding, context).map(({ id, pages }) => ({
      id,
      pages,
      group,
    }))
  })
}

export interface PageAddress {
  group: ModuleGroup
  module: string
  page: string
}

export function shellPageAccess(
  selection: ShellBindings,
  context: ModuleContext,
  address: PageAddress
): PageAccess {
  if (selection.active === null) {
    const open = shellModules(selection, context).some(
      (m) =>
        m.group === address.group &&
        m.id === address.module &&
        m.pages.includes(address.page)
    )
    return open ? "open" : "unknown"
  }
  const binding = selection.groups[address.group]
  if (!binding) {
    // The group is not this person's; unknown addresses still read as unknown.
    const outsider = pageAccess(selection.active, context, address)
    return outsider === "unknown" ? "unknown" : "forbidden"
  }
  return pageAccess(binding, context, address)
}

function entry(module?: string, page?: string): Partial<PageAddress> {
  return {
    ...(module === undefined ? {} : { module }),
    ...(page === undefined ? {} : { page }),
  }
}

/**
 * The menu entry an address belongs to, read from the path, so drawn pages with
 * their own static routes and their detail pages (`…/organizations/$id`) light up
 * the same entry as the dynamic route did.
 */
export function addressOfPath(
  shell: Shell,
  pathname: string
): Partial<PageAddress> {
  const [first, ...segments] = pathname.split("/").filter(Boolean)
  if (first !== shell) return {}
  const [a, b, c] = segments
  switch (shell) {
    case "management":
      return a === "center" || a === "organization"
        ? { group: a, ...entry(b, c) }
        : {}
    case "platform":
      return { group: "platform", ...entry(a, b) }
    default:
      // A Ben module has one page of the same name.
      return { group: "me", ...entry(a, a) }
  }
}
