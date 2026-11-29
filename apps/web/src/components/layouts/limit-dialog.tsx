import { useTranslation } from "react-i18next"

import { LinkButton } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"

/**
 * The contextual limit dialog (ADR-002, rule 7): a plan limit stopped an
 * action. It says what the limit is and where upgrading is explained; nothing
 * is locked in the menus.
 */
export function LimitDialog({
  isOpen,
  onOpenChange,
  title,
  description,
}: {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
}) {
  const { t } = useTranslation(["organization", "shell"])
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      closeLabel={t("shell:close")}
      className="sm:max-w-md"
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <DialogFooter closeLabel={t("organization:limit.later")}>
        <LinkButton href="/management/organization/organizations/billing">
          {t("organization:limit.plans")}
        </LinkButton>
      </DialogFooter>
    </Dialog>
  )
}
