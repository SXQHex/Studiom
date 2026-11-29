import type { Center, Organization } from "@workspace/contracts/organization"
import type { Binding } from "@workspace/contracts/person"

type BindingOf<Scope extends Binding["scope"]> = Extract<
  Binding,
  { scope: Scope }
>

/** An organization the person manages or works in, with the centers they work in. */
export interface Workspace {
  organization: Organization
  /** The organization itself; null for someone who only works in its centers. */
  management: BindingOf<"organization"> | null
  centers: { center: Center; binding: BindingOf<"center"> }[]
}

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, "tr")

/** The organizations of the switcher (ADR-001), each with its centers, by name. */
export function workspacesOf(
  bindings: readonly Binding[],
  organizations: readonly Organization[],
  centers: readonly Center[]
): Workspace[] {
  const active = bindings.filter((b) => b.status === "active")
  return organizations.toSorted(byName).flatMap((organization) => {
    const own = active.filter(
      (b) =>
        (b.scope === "organization" || b.scope === "center") &&
        b.organizationId === organization.id
    )
    if (own.length === 0) return []
    return {
      organization,
      management: own.find((b) => b.scope === "organization") ?? null,
      centers: centers.toSorted(byName).flatMap((center) => {
        const binding = own.find(
          (b) => b.scope === "center" && b.centerId === center.id
        )
        return binding?.scope === "center" ? { center, binding } : []
      }),
    }
  })
}
