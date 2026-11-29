import { useNavigate } from "@tanstack/react-router"
import { useEffect } from "react"
import { useTranslation } from "react-i18next"

import {
  Command,
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@workspace/ui/components/command"

import { useNavLabel } from "./nav-label"
import type { NavModule, PageAddress } from "./navigation"

/** The prototype's "go to page" window over the pages of the current shell. */
export function PageSearch({
  modules,
  isOpen,
  onOpenChange,
}: {
  modules: readonly NavModule[]
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
}) {
  const { t } = useTranslation("shell")
  const label = useNavLabel()
  const navigate = useNavigate()

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k") return
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      onOpenChange(!isOpen)
    }
    // Capture phase: a focused React Aria control keeps key events to itself.
    document.addEventListener("keydown", onKey, true)
    return () => {
      document.removeEventListener("keydown", onKey, true)
    }
  }, [isOpen, onOpenChange])

  const open = ({ group, module, page }: PageAddress) => {
    onOpenChange(false)
    if (group === "me") {
      void navigate({ to: "/me/$module", params: { module } })
    } else if (group === "platform") {
      void navigate({
        to: "/platform/$module/$page",
        params: { module, page },
      })
    } else {
      void navigate({
        to: "/management/$group/$module/$page",
        params: { group, module, page },
      })
    }
  }

  // Unmounted while closed, so it leaves at once: WebKit can cancel the closing
  // animation of a window that also changes the page, and then never removes it.
  if (!isOpen) return null

  return (
    <CommandDialog
      open
      onOpenChange={onOpenChange}
      title={t("searchLabel")}
      description={t("searchHint")}
      closeLabel={t("close")}
    >
      {/* The whole window scrolls: a list that scrolls by itself holds nothing the
          Tab key reaches, so keyboard users could not scroll it. */}
      <Command className="max-h-[min(24rem,60dvh)] scroll-pt-12 overflow-y-auto">
        <div className="sticky top-0 z-10 bg-popover">
          <CommandInput
            placeholder={t("search")}
            aria-label={t("searchLabel")}
          />
        </div>
        <CommandList
          className="max-h-none overflow-visible"
          aria-label={t("pages")}
          renderEmptyState={() => (
            <p className="py-6 text-center text-sm">{t("searchEmpty")}</p>
          )}
        >
          {modules.map((m) => {
            const key = `${m.group}.${m.id}`
            const moduleName = label(key)
            return (
              <CommandGroup key={key} id={key} heading={moduleName}>
                {m.pages.map((page) => {
                  const name =
                    m.pages.length < 2 ? moduleName : label(`${key}.${page}`)
                  return (
                    <CommandItem
                      key={page}
                      id={`${key}.${page}`}
                      // The module name finds its pages too.
                      textValue={`${name} ${moduleName}`}
                      onAction={() => {
                        open({ group: m.group, module: m.id, page })
                      }}
                    >
                      {name}
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            )
          })}
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
