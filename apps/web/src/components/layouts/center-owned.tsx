import { useRouter } from "@tanstack/react-router"
import { useEffect, type ReactNode } from "react"

/**
 * A center's record opened by its address. Switching center keeps the address, so a
 * session or event of the center left behind leads to the current center's list
 * instead of being drawn with this center's rooms, staff and actions.
 */
export function CenterOwned({
  centerId,
  currentCenterId,
  listHref,
  children,
}: {
  /** The center the record belongs to. */
  centerId: string
  /** The center the shell is on. */
  currentCenterId: string
  /** The current center's list of such records. */
  listHref: string
  children: ReactNode
}) {
  const { history } = useRouter()
  const foreign = centerId !== currentCenterId
  useEffect(() => {
    if (foreign) history.replace(listHref)
  }, [foreign, history, listHref])
  return foreign ? null : children
}
