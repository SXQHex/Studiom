import { useTranslation } from "react-i18next"

import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import type { CenterFilterState } from "./use-center-filter"

const all = "all"

/** The center select of an Organizasyon page; "All centers" only where it fits. */
export function CenterFilter({
  state,
  allowAll,
}: {
  state: CenterFilterState
  allowAll: boolean
}) {
  const { t } = useTranslation("oversight")
  return (
    <Select
      className="flex w-full max-w-60 flex-col gap-2"
      value={state.centerId ?? (allowAll ? all : null)}
      onChange={(key) => {
        const id = String(key)
        state.setCenter(id === all ? undefined : id)
      }}
    >
      <Label>{t("filters.center")}</Label>
      <SelectTrigger className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {allowAll ? (
          <SelectItem id={all}>{t("filters.allCenters")}</SelectItem>
        ) : null}
        {state.centers.map((c) => (
          <SelectItem key={c.id} id={c.id}>
            {c.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
