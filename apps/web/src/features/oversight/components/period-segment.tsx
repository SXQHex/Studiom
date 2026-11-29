import type { ReportPeriod } from "@workspace/contracts/oversight"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Segment } from "./filters"

/** The 30 / 90 day segment both report pages share. */
export function usePeriodSegment() {
  const { t } = useTranslation("oversight")
  const [days, setDays] = useState<ReportPeriod>(30)
  const segment = (
    <Segment
      label={t("filters.period")}
      value={days}
      options={[
        { id: 30 as const, label: t("reports.last30") },
        { id: 90 as const, label: t("reports.last90") },
      ]}
      onChange={setDays}
    />
  )
  return { days, segment }
}
