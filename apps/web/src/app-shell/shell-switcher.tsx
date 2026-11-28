import { useNavigate, useRouter } from "@tanstack/react-router"
import { CheckIcon, ChevronsUpDownIcon, UserRoundIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"

import { rememberBinding } from "@/domain/bindings/last-binding"

import type { Place } from "./places"

/**
 * The workspace switcher: it shows only the current place's name, with "switch user"
 * at its end. With one place to go there is no switcher (ADR-001); a phone, which
 * has no icon rail, then keeps the menu for "switch user" alone.
 */
export function ShellSwitcher({
  currentId,
  currentName,
  places,
}: {
  currentId: string
  currentName: string
  places: readonly Place[]
}) {
  const { t } = useTranslation("shell")
  const navigate = useNavigate()
  const router = useRouter()
  const several = places.length > 1
  const nameOf = (place: Place) => place.name ?? t(place.shell)

  const go = async (place: Place) => {
    if (place.binding && place.id !== currentId) {
      rememberBinding(place.binding)
      await router.invalidate()
    }
    await navigate({ to: `/${place.shell}` })
  }

  return (
    <DropdownMenuTrigger>
      <Button
        variant="outline"
        size="sm"
        className={`max-w-32 min-w-0 shrink in-data-[shell=platform]:border-current/25 in-data-[shell=platform]:bg-transparent in-data-[shell=platform]:text-inherit md:max-w-56 md:shrink-0 dark:in-data-[shell=platform]:border-current/25 dark:in-data-[shell=platform]:bg-transparent ${several ? "" : "md:hidden"}`}
      >
        <span className="truncate">{currentName}</span>
        <ChevronsUpDownIcon aria-hidden data-icon="inline-end" />
      </Button>
      <DropdownMenu className="w-56" placement="bottom end">
        {places.map((place) => (
          <DropdownMenuItem
            key={place.id}
            textValue={nameOf(place)}
            onAction={() => void go(place)}
          >
            {nameOf(place)}
            {place.id === currentId ? (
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
