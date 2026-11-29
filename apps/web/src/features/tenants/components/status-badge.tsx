import type { Organization } from "@workspace/contracts/organization"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"

const variants = {
  active: "secondary",
  trial: "outline",
  suspended: "destructive",
} as const satisfies Record<Organization["status"], string>

export function StatusBadge({ status }: { status: Organization["status"] }) {
  const { t } = useTranslation("platform")
  const labels: Record<Organization["status"], string> = {
    active: t("status.active"),
    trial: t("status.trial"),
    suspended: t("status.suspended"),
  }
  return <Badge variant={variants[status]}>{labels[status]}</Badge>
}
