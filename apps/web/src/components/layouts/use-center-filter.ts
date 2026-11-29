import { useQuery } from "@tanstack/react-query"
import { useLocation, useNavigate, useSearch } from "@tanstack/react-router"
import type { Center } from "@workspace/contracts/organization"

import { centersQuery } from "@/features/organizations/api/queries"

const storageKey = (organizationId: string) =>
  `studiom.oversight.center.${organizationId}`

function remembered(organizationId: string): string | null {
  try {
    return localStorage.getItem(storageKey(organizationId))
  } catch {
    return null
  }
}

export interface CenterFilterState {
  /** The active centers to choose from; empty until they load. */
  centers: Center[]
  /** The chosen center; undefined means all centers. */
  centerId: string | undefined
  center: Center | undefined
  setCenter: (centerId: string | undefined) => void
}

/**
 * The center of an Organizasyon page is a filter, not a context (`?center=`,
 * ADR-002). Row-level pages always have one, the last chosen by default;
 * pages of summed or small data may also show all centers.
 */
export function useCenterFilter(
  organizationId: string,
  { allowAll }: { allowAll: boolean }
): CenterFilterState {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const search: { center?: string } = useSearch({ strict: false })
  const centers = (
    useQuery(centersQuery(organizationId)).data?.items ?? []
  ).filter((c) => c.status === "active")
  const known = (id: string | null | undefined) =>
    id !== null && id !== undefined && centers.some((c) => c.id === id)
  const last = remembered(organizationId)
  const centerId = known(search.center)
    ? search.center
    : allowAll
      ? undefined
      : known(last)
        ? (last ?? undefined)
        : centers[0]?.id
  return {
    centers,
    centerId,
    center: centers.find((c) => c.id === centerId),
    setCenter: (next) => {
      if (next !== undefined) {
        try {
          localStorage.setItem(storageKey(organizationId), next)
        } catch {
          // A private window may refuse storage; the filter still works.
        }
      }
      // A new center starts the page over, so an open person closes too.
      const query =
        next === undefined ? "" : `?${new URLSearchParams({ center: next })}`
      void navigate({ href: `${pathname}${query}`, replace: true })
    },
  }
}
