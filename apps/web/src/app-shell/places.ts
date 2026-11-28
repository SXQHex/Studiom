import type { Organization } from "@workspace/contracts/organization"
import type { Binding } from "@workspace/contracts/person"

import { shellOf, type Shell } from "./navigation"

/** A row of the workspace switcher (ADR-001). */
export interface Place {
  /** "platform", "me" or the organization's id. */
  id: string
  shell: Shell
  /** The organization's name; null for Platform, Ben or an unknown organization. */
  name: string | null
  /** The binding to work with in an organization. */
  binding: Binding | null
}

const fixed = (shell: "platform" | "me"): Place => ({
  id: shell,
  shell,
  name: null,
  binding: null,
})

/**
 * Platform, then the person's organizations by name, then Ben, which every account
 * has. Someone with a single binding has nothing to switch to.
 */
export function placesOf(
  bindings: readonly Binding[],
  organizations: readonly Organization[]
): Place[] {
  if (bindings.length < 2) return []
  const own = bindings.filter((b) => shellOf(b) === "studio")
  const tenants = [
    ...new Set(
      own.flatMap((b) => ("organizationId" in b ? b.organizationId : []))
    ),
  ]
    .map((id): Place => {
      const inTenant = own.filter(
        (b) => "organizationId" in b && b.organizationId === id
      )
      return {
        id,
        shell: "studio",
        name: organizations.find((o) => o.id === id)?.name ?? null,
        // A center binding opens both menu groups; else the organization one.
        binding:
          inTenant.find((b) => b.scope === "center") ?? inTenant[0] ?? null,
      }
    })
    .toSorted((x, y) => (x.name ?? "").localeCompare(y.name ?? "", "tr"))
  const places = [
    ...(bindings.some((b) => b.scope === "platform")
      ? [fixed("platform")]
      : []),
    ...tenants,
    fixed("me"),
  ]
  return places.length > 1 ? places : []
}
