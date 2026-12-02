import type { PrivateRequestStatus } from "@workspace/contracts/desk"
import { CheckIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"

/** A request's state as the target badges it (`BD`). */
export function RequestBadge({ status }: { status: PrivateRequestStatus }) {
  const { t } = useTranslation("center")
  if (status === "pending") {
    return <Badge variant="outline">{t("requests.status.pending")}</Badge>
  }
  if (status === "accepted") {
    return (
      <Badge variant="outline" className="text-success">
        <CheckIcon data-icon="inline-start" />
        {t("requests.status.accepted")}
      </Badge>
    )
  }
  if (status === "declined") {
    return (
      <Badge variant="outline" className="text-destructive">
        {t("requests.status.declined")}
      </Badge>
    )
  }
  return (
    <Badge variant="secondary" className="text-muted-foreground">
      {status === "proposed"
        ? t("requests.status.proposed")
        : t("requests.status.withdrawn")}
    </Badge>
  )
}
