import { I18nProvider, RouterProvider } from "react-aria-components"

/**
 * Gives every component the language for dates, numbers and mirroring, and lets
 * links navigate through the app's router (React Aria's documented setup).
 */
function UiProvider({
  locale,
  navigate,
  useHref,
  children,
}: {
  locale: string
  navigate: (href: string) => void
  useHref: (href: string) => string
  children: React.ReactNode
}) {
  return (
    <I18nProvider locale={locale}>
      <RouterProvider navigate={navigate} useHref={useHref}>
        {children}
      </RouterProvider>
    </I18nProvider>
  )
}

export { UiProvider }
