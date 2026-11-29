import { getRouteApi } from "@tanstack/react-router"
import type { ReactNode } from "react"

import { shellPageAccess, type PageAddress } from "./navigation"
import { ShellPage } from "./shell-layout"

const management = getRouteApi("/management")

/**
 * A drawn Yönetim page. Its static route skips the dynamic route's check, so the
 * same check runs here: the page when it opens, else why it does not (ADR-002).
 */
export function ManagementDrawnPage({
  address,
  children,
}: {
  address: PageAddress
  children: ReactNode
}) {
  const data = management.useLoaderData()
  const { selection, context } = data
  if (selection && shellPageAccess(selection, context, address) === "open") {
    return children
  }
  return <ShellPage data={data} address={address} />
}
