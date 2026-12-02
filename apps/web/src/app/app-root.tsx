import { Outlet, useRouter } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { UiProvider } from "@workspace/ui/components/provider"

/**
 * Connects the components' links to TanStack Router and gives them the active
 * i18next language for dates, numbers and mirroring.
 */
export function AppRoot() {
  const router = useRouter()
  const { i18n } = useTranslation()

  return (
    <UiProvider
      locale={i18n.resolvedLanguage ?? i18n.language}
      navigate={(href) => {
        router.history.push(href)
      }}
      useHref={(href) => router.history.createHref(href)}
    >
      <Outlet />
    </UiProvider>
  )
}
