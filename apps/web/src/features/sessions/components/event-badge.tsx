import type { StudioEvent } from "@workspace/contracts/schedule"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"

/** An event's state as the target badges it (`ST`). */
export function EventBadge({ status }: { status: StudioEvent["status"] }) {
  const { t } = useTranslation("center")
  if (status === "draft") {
    return (
      <Badge variant="secondary" className="text-muted-foreground">
        {t("events.status.draft")}
      </Badge>
    )
  }
  if (status === "done") {
    return (
      <Badge variant="outline" className="text-success">
        {t("events.status.done")}
      </Badge>
    )
  }
  if (status === "cancelled") {
    return (
      <Badge variant="outline" className="text-destructive">
        {t("events.status.cancelled")}
      </Badge>
    )
  }
  return <Badge variant="outline">{t("events.status.published")}</Badge>
}
