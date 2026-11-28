import { useNavigate } from "@tanstack/react-router"
import { CheckIcon, ChevronsUpDownIcon, UserRoundIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"

import type { Shell } from "./navigation"

/**
 * A menu of the shell names only (Platform, Yönetim, Ben), with "switch user" at its
 * end. With one place to go there is no switcher (ADR-001); a phone, which has no
 * icon rail, then keeps the menu for "switch user" alone.
 */
export function ShellSwitcher({
  current,
  shells,
}: {
  current: Shell
  shells: readonly Shell[]
}) {
  const { t } = useTranslation("shell")
  const navigate = useNavigate()
  const several = shells.length > 1

  return (
    <DropdownMenuTrigger>
      <Button
        variant="outline"
        size="sm"
        className={`shrink-0 in-data-[shell=platform]:border-current/25 in-data-[shell=platform]:bg-transparent in-data-[shell=platform]:text-inherit dark:in-data-[shell=platform]:border-current/25 dark:in-data-[shell=platform]:bg-transparent ${several ? "" : "md:hidden"}`}
      >
        {t(current)}
        <ChevronsUpDownIcon aria-hidden data-icon="inline-end" />
      </Button>
      <DropdownMenu className="w-48" placement="bottom end">
        {shells.map((shell) => (
          <DropdownMenuItem
            key={shell}
            textValue={t(shell)}
            onAction={() => void navigate({ to: `/${shell}` })}
          >
            {t(shell)}
            {shell === current ? (
              <CheckIcon aria-hidden className="ms-auto" />
            ) : null}
          </DropdownMenuItem>
        ))}
        {several ? <DropdownMenuSeparator /> : null}
        <DropdownMenuItem
          textValue={t("switchUser")}
          onAction={() => void navigate({ to: "/auth/login" })}
        >
          <UserRoundIcon aria-hidden />
          {t("switchUser")}
        </DropdownMenuItem>
      </DropdownMenu>
    </DropdownMenuTrigger>
  )
}
