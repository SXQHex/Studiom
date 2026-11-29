import { useNavigate } from "@tanstack/react-router"
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"

import type { Shell } from "./navigation"

/**
 * A menu of the shell names only (Platform, Yönetim, Ben). With one place to go
 * there is no switcher (ADR-001).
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
  if (shells.length < 2) return null

  return (
    <DropdownMenuTrigger>
      <Button
        variant="outline"
        size="sm"
        className="shrink-0 in-data-[shell=platform]:border-current/25 in-data-[shell=platform]:bg-transparent in-data-[shell=platform]:text-inherit dark:in-data-[shell=platform]:border-current/25 dark:in-data-[shell=platform]:bg-transparent"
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
      </DropdownMenu>
    </DropdownMenuTrigger>
  )
}
