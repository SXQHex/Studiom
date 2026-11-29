import { useLocation, useNavigate, useRouter } from "@tanstack/react-router"
import { CircleHelpIcon, UserRoundIcon } from "lucide-react"
import { useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { LinkButton } from "@workspace/ui/components/button"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@workspace/ui/components/sidebar"

import { rememberBinding } from "@/features/bindings/api/last-binding"

import { centerGroups, initials } from "./center-groups"
import type { ShellData } from "./load-shell"
import { moduleIcon } from "./module-icons"
import { useNavLabel } from "./nav-label"
import { ButtonPageLink, SidebarHelpLink, SidebarPageLink } from "./nav-link"
import { addressOfPath, type NavModule, type Shell } from "./navigation"
import { Notifications } from "./notifications"
import { PageSearch } from "./page-search"
import { ShellSwitcher } from "./shell-switcher"
import { SiteHeader } from "./site-header"
import { SupportBanner } from "./support-banner"
import { TeamSwitcher, type TeamMenuProps } from "./team-switcher"
import { ThemeMenu } from "./theme-menu"

/**
 * A phone bar scrolls sideways; the current entry must not stay out of sight.
 * Given only to the current entry, so it runs when the current entry changes.
 */
function showCurrent(entry: HTMLElement | null) {
  entry?.scrollIntoView({ block: "nearest", inline: "center" })
}

/** The sidebar component stores its state in this cookie. */
function sidebarOpen() {
  return !document.cookie.includes("sidebar_state=false")
}

const sidebarWidth: React.CSSProperties & Record<`--${string}`, string> = {
  "--sidebar-width": "19rem",
}

/**
 * The frame of the signed-in shells (ADR-002): on a desktop an icon rail of modules
 * and a panel of the module's pages; on a phone the modules in a bottom bar and the
 * pages in a row at the top.
 */
export function AppShell({
  shell,
  modules,
  data,
  children,
}: {
  shell: Shell
  modules: readonly NavModule[]
  data: ShellData
  children: ReactNode
}) {
  const { t } = useTranslation("shell")
  const label = useNavLabel()
  const router = useRouter()
  const navigate = useNavigate()
  const { subtitle, centerName, workspaces, activeBindingId, shells } = data
  const [searching, setSearching] = useState(false)
  const pathname = useLocation({ select: (location) => location.pathname })
  const address = addressOfPath(shell, pathname)
  const current = modules.find(
    (m) => m.group === address.group && m.id === address.module
  )
  const currentPage = address.page

  const shellName = t(shell)
  const rail = modules.map((m) => {
    const key = `${m.group}.${m.id}`
    return {
      key,
      name: label(key),
      Icon: moduleIcon(key),
      isActive: m === current,
      isSinglePage: m.pages.length < 2,
      address: { group: m.group, module: m.id, page: m.pages[0] ?? m.id },
    }
  })
  const pages =
    current === undefined || current.pages.length < 2
      ? []
      : current.pages.map((page) => ({
          key: page,
          name: label(`${current.group}.${current.id}.${page}`),
          isActive: page === currentPage,
          address: { group: current.group, module: current.id, page },
        }))

  const moduleName = current ? label(`${current.group}.${current.id}`) : null
  // The help page belongs to no module; every shell opens it from its foot.
  const onHelp = pathname === `/${shell}/help`
  const pageName = onHelp
    ? t("help")
    : current && currentPage
      ? label(
          current.pages.length < 2
            ? `${current.group}.${current.id}`
            : `${current.group}.${current.id}.${currentPage}`
        )
      : shellName
  const title = shell === "platform" ? "Studiom" : subtitle
  const detail =
    shell === "management" ? (centerName ?? t("allCenters")) : shellName
  const manage = data.selection?.groups.organization
    ? {
        label: t("manageCenters"),
        onAction: () =>
          void navigate({
            to: "/management/$group/$module/$page",
            params: {
              group: "organization",
              module: "organizations",
              page: "centers",
            },
          }),
      }
    : undefined
  const centerMenu: TeamMenuProps = {
    groups:
      shell === "management"
        ? centerGroups(workspaces, {
            center: t("center"),
            organizationWide: t("organizationWide"),
          })
        : [],
    activeId: activeBindingId ?? undefined,
    manage: shell === "management" ? manage : undefined,
    onSelect: (id) => {
      const chosen = data.context.bindings.find((b) => b.id === id)
      const from = data.selection?.active
      if (!chosen) return
      rememberBinding(chosen)
      void router.invalidate().then(async () => {
        // The open page may not exist in the other organization.
        if (
          from &&
          "organizationId" in from &&
          "organizationId" in chosen &&
          from.organizationId !== chosen.organizationId
        ) {
          await navigate({ to: "/management" })
        }
      })
    },
  }
  const switcher = (
    <TeamSwitcher
      {...centerMenu}
      current={{ name: title, logo: initials(title), detail }}
    />
  )
  // Yönetim has one navigation at every width, its sidebar (ADR-027); the other
  // shells have bars on a phone (ADR-002).
  const phoneBars = shell !== "management"

  // A tenant sees its organization's own name in the head and the breadcrumb.
  const placeName = shell === "management" ? subtitle : shellName

  return (
    <SidebarProvider defaultOpen={sidebarOpen()} style={sidebarWidth}>
      <Sidebar
        collapsible="icon"
        className="overflow-hidden *:data-[sidebar=sidebar]:flex-row"
        {...(phoneBars
          ? {}
          : {
              drawerLabels: {
                title: t("menu"),
                description: t("menuHint"),
              },
            })}
      >
        <Sidebar
          collapsible="none"
          className="w-[calc(var(--sidebar-width-icon)+1px)]! border-e"
        >
          <SidebarHeader className="hidden group-data-[collapsible=icon]:flex">
            {switcher}
          </SidebarHeader>
          <SidebarContent>
            <nav aria-label={t("modules")}>
              <SidebarGroup className="px-2">
                <SidebarMenu className="items-center">
                  {rail.map((item) => (
                    <SidebarMenuItem key={item.key}>
                      <SidebarPageLink
                        address={item.address}
                        isActive={item.isActive}
                        tooltip={item.name}
                        // A module with one page is a page choice by itself.
                        closesDrawer={item.isSinglePage}
                        className="size-8 justify-center p-2!"
                      >
                        <item.Icon aria-hidden />
                        <span className="sr-only">{item.name}</span>
                      </SidebarPageLink>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroup>
            </nav>
          </SidebarContent>
          <SidebarFooter className="items-center">
            <SidebarHelpLink
              shell={shell}
              aria-label={t("help")}
              isActive={onHelp}
              className="size-8 justify-center p-2!"
            >
              <CircleHelpIcon aria-hidden />
            </SidebarHelpLink>
            <SidebarMenuButton
              href="/auth/login"
              aria-label={t("switchUser")}
              className="size-8 justify-center p-2!"
            >
              <UserRoundIcon aria-hidden />
            </SidebarMenuButton>
          </SidebarFooter>
        </Sidebar>
        <Sidebar
          collapsible="none"
          className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden"
        >
          <SidebarHeader>{switcher}</SidebarHeader>
          <SidebarContent>
            <nav aria-label={t("pages")}>
              <SidebarGroup>
                {pages.length > 0 ? (
                  <SidebarGroupLabel>{moduleName}</SidebarGroupLabel>
                ) : null}
                <SidebarMenu>
                  {pages.map((item) => (
                    <SidebarMenuItem key={item.key}>
                      <SidebarPageLink
                        address={item.address}
                        isActive={item.isActive}
                        closesDrawer
                      >
                        <span>{item.name}</span>
                      </SidebarPageLink>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroup>
            </nav>
          </SidebarContent>
        </Sidebar>
      </Sidebar>
      <div
        className={`flex min-w-0 flex-1 flex-col [--header-height:calc(--spacing(14))] ${phoneBars ? "pb-20 md:pb-0" : ""}`}
      >
        {shell === "management" ? (
          <SupportBanner
            enabled={data.context.bindings.some((b) => b.scope === "platform")}
          />
        ) : null}
        <SiteHeader
          shell={shell}
          area={placeName}
          page={pageName}
          onSearch={() => {
            setSearching(true)
          }}
          beforeSearch={<ShellSwitcher current={shell} shells={shells} />}
          afterSearch={
            <>
              <ThemeMenu />
              <Notifications />
            </>
          }
        />
        {phoneBars && pages.length > 0 ? (
          <nav
            aria-label={t("pages")}
            className="flex gap-1 overflow-x-auto border-b p-2 md:hidden"
          >
            {pages.map((item) => (
              <div
                key={item.key}
                ref={item.isActive ? showCurrent : null}
                className="flex shrink-0"
              >
                <ButtonPageLink address={item.address} isActive={item.isActive}>
                  {item.name}
                </ButtonPageLink>
              </div>
            ))}
          </nav>
        ) : null}
        <SidebarInset>{children}</SidebarInset>
        {phoneBars ? (
          <div className="fixed inset-x-0 bottom-0 z-20 flex gap-1 border-t bg-background p-2 md:hidden">
            {/* The bottom start corner of the page, as the rail's foot on a desktop. */}
            <LinkButton
              href="/auth/login"
              variant="ghost"
              aria-label={t("switchUser")}
              className="h-auto shrink-0 flex-col gap-1 border-e py-1.5 text-xs"
            >
              <UserRoundIcon aria-hidden />
              {t("user")}
            </LinkButton>
            <LinkButton
              href={`/${shell}/help`}
              variant="ghost"
              aria-label={t("help")}
              {...(onHelp ? { "aria-current": "page" as const } : {})}
              className="h-auto shrink-0 flex-col gap-1 border-e py-1.5 text-xs"
            >
              <CircleHelpIcon aria-hidden />
              {t("help")}
            </LinkButton>
            <nav
              aria-label={t("modules")}
              className="flex min-w-0 flex-1 gap-1 overflow-x-auto"
            >
              {rail.map((item) => (
                <div
                  key={item.key}
                  ref={item.isActive ? showCurrent : null}
                  className="flex min-w-16 flex-1 shrink-0"
                >
                  <ButtonPageLink
                    address={item.address}
                    isActive={item.isActive}
                    className="h-auto w-full flex-col gap-1 py-1.5 text-xs"
                  >
                    <item.Icon aria-hidden />
                    {item.name}
                  </ButtonPageLink>
                </div>
              ))}
            </nav>
          </div>
        ) : null}
      </div>
      <PageSearch
        modules={modules}
        isOpen={searching}
        onOpenChange={setSearching}
      />
    </SidebarProvider>
  )
}
