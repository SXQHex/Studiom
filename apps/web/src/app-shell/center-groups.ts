import type { StudioWorkspace } from "@/domain/bindings/workspaces"

import type { TeamGroup } from "./team-switcher"

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toLocaleUpperCase("tr")

/**
 * The rows of the center menu. One studio lists its centers under "Merkez". With
 * more, each studio is a heading; a studio the person only manages is one row.
 */
export function centerGroups(
  studios: readonly StudioWorkspace[],
  labels: { center: string; organizationWide: string }
): TeamGroup[] {
  const several = studios.length > 1
  return studios.flatMap(({ organization, management, centers }) => {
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
