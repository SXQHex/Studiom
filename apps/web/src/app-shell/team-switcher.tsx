import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar"
import { Building2Icon, CheckIcon, ChevronsUpDownIcon } from "lucide-react"
import type { ReactNode } from "react"

/** A row of the menu: a center, or a studio managed as a whole. */
interface Team {
  id: string
  name: string
  logo: ReactNode
}

export interface TeamGroup {
  label: string
  teams: readonly Team[]
}

export interface TeamMenuProps {
  groups: readonly TeamGroup[]
  activeId: string | undefined
  onSelect: (id: string) => void
  /** The block's last row; absent for someone who cannot manage centers. */
  manage?: { label: string; onAction: () => void } | undefined
}

function TeamMenu({ groups, activeId, onSelect, manage }: TeamMenuProps) {
  return (
    <DropdownMenu className="w-fit" placement="bottom start" offset={4}>
      {groups.map((group) => (
        <DropdownMenuGroup key={group.label}>
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            {group.label}
          </DropdownMenuLabel>
          {group.teams.map((team) => (
            <DropdownMenuItem
              key={team.id}
              textValue={team.name}
              onAction={() => {
                onSelect(team.id)
              }}
              className="gap-2 p-2"
            >
              <div className="flex size-6 items-center justify-center rounded-md border">
                {team.logo}
              </div>
              {team.name}
              {team.id === activeId ? (
                <CheckIcon aria-hidden className="ms-auto" />
              ) : null}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      ))}
      {manage ? (
        <>
          {groups.length > 0 ? <DropdownMenuSeparator /> : null}
          <DropdownMenuGroup>
            <DropdownMenuItem className="gap-2 p-2" onAction={manage.onAction}>
              <div className="flex size-6 items-center justify-center rounded-md border bg-transparent">
                <Building2Icon className="size-4" />
              </div>
              <div className="font-medium text-muted-foreground">
                {manage.label}
              </div>
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </>
      ) : null}
    </DropdownMenu>
  )
}

/** The block's switcher at the head of the page panel: the studio and the center. */
export function TeamSwitcher({
  current,
  ...menu
}: TeamMenuProps & {
  current: { name: string; logo: ReactNode; detail: string }
}) {
  const face = (
    <>
      <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
        {current.logo}
      </div>
      <div className="grid flex-1 text-start text-sm leading-tight">
        <span className="truncate font-medium">{current.name}</span>
        <span className="truncate text-xs">{current.detail}</span>
      </div>
    </>
  )
  const opens = menu.groups.length > 0 || menu.manage !== undefined
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        {opens ? (
          <DropdownMenuTrigger>
            <SidebarMenuButton
              size="lg"
              className="aria-expanded:bg-sidebar-accent aria-expanded:text-sidebar-accent-foreground"
            >
              {face}
              <ChevronsUpDownIcon className="ms-auto" />
            </SidebarMenuButton>
            <TeamMenu {...menu} />
          </DropdownMenuTrigger>
        ) : (
          <div className="flex h-12 items-center gap-2 overflow-hidden px-2 group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:p-0">
            {face}
          </div>
        )}
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

/** The phone has no panel: the center name beside the page name opens the menu. */
export function TeamButton({
  detail,
  ...menu
}: TeamMenuProps & { detail: string }) {
  if (menu.groups.length === 0 && menu.manage === undefined) return null
  return (
    <DropdownMenuTrigger>
      <Button
        variant="ghost"
        size="sm"
        className="min-w-0 shrink px-2 md:hidden"
      >
        <span className="truncate">{detail}</span>
        <ChevronsUpDownIcon aria-hidden data-icon="inline-end" />
      </Button>
      <TeamMenu {...menu} />
    </DropdownMenuTrigger>
  )
}
