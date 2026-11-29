import { createContext, useContext } from "react"

export const SidebarContext = createContext<{
  state: "expanded" | "collapsed"
  open: boolean
  setOpen: (open: boolean | ((open: boolean) => boolean)) => void
  toggleSidebar: () => void
  /** Below the `md` width the sidebar is a drawer with its own open state. */
  isMobile: boolean
  openMobile: boolean
  setOpenMobile: (open: boolean) => void
} | null>(null)

export function useSidebar() {
  const context = useContext(SidebarContext)
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.")
  }

  return context
}
