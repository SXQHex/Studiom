import { getRouteApi } from "@tanstack/react-router"
import { Suspense, type ComponentType, type ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { LoadingState } from "@workspace/ui/components/loading-state"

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

/**
 * The drawn pages of one Organizasyon module behind a single `$page` route, so
 * the first load carries one route instead of one per page. A page that is not
 * drawn yet falls back to the shell's own page.
 */
export function ManagementDrawnPages({
  module,
  page,
  pages,
}: {
  module: string
  page: string
  pages: Partial<Record<string, ComponentType>>
}) {
  const { t } = useTranslation("common")
  const data = management.useLoaderData()
  const Page = Object.hasOwn(pages, page) ? pages[page] : undefined
  if (!Page) {
    return (
      <ShellPage
        data={data}
        address={{ group: "organization", module, page }}
      />
    )
  }
  return (
    <Suspense fallback={<LoadingState label={t("loading.label")} />}>
      <Page />
    </Suspense>
  )
}
