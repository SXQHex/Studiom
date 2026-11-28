import { PanelLeftIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
} from "@workspace/ui/components/breadcrumb"
import { Button } from "@workspace/ui/components/button"
import { Separator } from "@workspace/ui/components/separator"
import { useSidebar } from "@workspace/ui/lib/sidebar-context"

import type { Shell } from "./navigation"
import { SearchForm } from "./search-form"

/**
 * The header of the shadcn `sidebar-16` block: toggle, separator, breadcrumb and
 * search. The prototype's other header actions sit around the search.
 */
export function SiteHeader({
  shell,
  area,
  page,
  afterPage,
  onSearch,
  beforeSearch,
  afterSearch,
}: {
  shell: Shell
  area: string
  page: string
  /** Sits beside the page name. */
  afterPage: ReactNode
  onSearch: () => void
  beforeSearch: ReactNode
  afterSearch: ReactNode
}) {
  const { t } = useTranslation("shell")
  const { toggleSidebar } = useSidebar()

  return (
    <header
      data-shell={shell}
      className="sticky top-0 z-10 flex w-full items-center border-b bg-background data-[shell=platform]:bg-foreground data-[shell=platform]:text-background"
    >
      <div className="flex h-(--header-height) w-full items-center gap-2 px-4">
        <Button
          className="h-8 w-8 max-md:hidden"
          variant="ghost"
          size="icon"
          aria-label={t("toggleSidebar")}
          onPress={toggleSidebar}
        >
          <PanelLeftIcon aria-hidden />
        </Button>
        {/* The block's `data-vertical:` classes do not match this Separator. */}
        <Separator
          orientation="vertical"
          className="me-2 h-4! self-center! in-data-[shell=platform]:bg-current/25 max-md:hidden"
        />
        {/* On a phone the page name keeps its room; the two buttons share the rest. */}
        <Breadcrumb
          aria-label={t("location")}
          className="min-w-0 max-sm:max-w-32 max-sm:shrink-0"
        >
          <BreadcrumbList className="flex-nowrap text-inherit">
            <BreadcrumbItem className="opacity-70 max-sm:hidden">
              <BreadcrumbLink href={`/${shell}`}>{area}</BreadcrumbLink>
            </BreadcrumbItem>

            <BreadcrumbItem className="min-w-0">
              <BreadcrumbPage className="truncate text-inherit">
                {page}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        {afterPage}
        <div className="ms-auto flex min-w-0 items-center gap-2 md:shrink-0">
          {beforeSearch}
          <SearchForm
            className="max-lg:hidden in-data-[shell=platform]:[&_input]:bg-background in-data-[shell=platform]:[&_input]:text-foreground in-data-[shell=platform]:[&_svg]:text-foreground"
            label={t("searchLabel")}
            placeholder={t("search")}
            onOpen={onSearch}
          />
          {afterSearch}
        </div>
      </div>
    </header>
  )
}
