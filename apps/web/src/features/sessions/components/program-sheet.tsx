import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { Sheet, SheetTitle } from "@workspace/ui/components/sheet"

/** The program's side sheet: a header, a scrolling body and a footer (target `.sheet`). */
export function ProgramSheet({
  isOpen,
  onClose,
  children,
}: {
  isOpen: boolean
  onClose: () => void
  children: ReactNode
}) {
  const { t } = useTranslation("shell")
  return (
    <Sheet
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      closeLabel={t("close")}
      className="w-full gap-0 bg-background data-[side=end]:w-full sm:max-w-[26rem]"
    >
      {children}
    </Sheet>
  )
}

export function ProgramSheetHead({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="border-b px-5 py-4 pe-12">
      <SheetTitle className="text-base leading-snug font-semibold">
        {title}
      </SheetTitle>
      {description === "" ? null : (
        <p className="mt-0.5 text-[0.8125rem] text-muted-foreground tabular-nums">
          {description}
        </p>
      )}
    </div>
  )
}

export function ProgramSheetBody({ children }: { children: ReactNode }) {
  return (
    <div className="grid flex-1 content-start gap-4 overflow-y-auto px-5 py-4">
      {children}
    </div>
  )
}

export function ProgramSheetFoot({ children }: { children: ReactNode }) {
  return (
    <div className="flex justify-end gap-2 border-t px-5 py-3">{children}</div>
  )
}
