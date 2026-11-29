import type { Workspace } from "@/features/bindings/api/workspaces"

import type { TeamGroup } from "./team-switcher"

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toLocaleUpperCase("tr")

/**
 * The rows of the center menu. One organization lists its centers under "Merkez".
 * With more, each organization is a heading; one the person only manages is one row.
 */
export function centerGroups(
  workspaces: readonly Workspace[],
  labels: { center: string; organizationWide: string }
): TeamGroup[] {
  const several = workspaces.length > 1
  return workspaces.flatMap(({ organization, management, centers }) => {
    const teams = centers.map(({ center, binding }) => ({
      id: binding.id,
      logo: initials(organization.name),
      name: center.name,
    }))
    if (several && teams.length === 0 && management) {
      teams.push({
        id: management.id,
        logo: initials(organization.name),
        name: labels.organizationWide,
      })
    }
    return teams.length === 0
      ? []
      : [{ label: several ? organization.name : labels.center, teams }]
  })
}
