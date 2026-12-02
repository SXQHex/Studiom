import type { PlatformRole } from "@workspace/contracts/person"
import { platformRole } from "@workspace/contracts/person"
import { useTranslation } from "react-i18next"

import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { Label } from "@workspace/ui/components/label"

import { useTeamLabels } from "./labels"

/** Owner or manager, with what each one may do under it. */
export function RoleChoice({
  id,
  value,
  onChange,
}: {
  id: string
  value: PlatformRole
  onChange: (role: PlatformRole) => void
}) {
  const { t } = useTranslation("platform")
  const labels = useTeamLabels()

  return (
    <div className="flex flex-col gap-2">
      <Label id={id} className="text-sm font-medium">
        {t("team.roleLabel")}
      </Label>
      <ToggleGroup
        aria-labelledby={id}
        aria-describedby={`${id}-hint`}
        variant="outline"
        size="sm"
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[value]}
        onSelectionChange={(keys) => {
          const next = platformRole.options.find((r) => keys.has(r))
          if (next) onChange(next)
        }}
      >
        {platformRole.options.map((role) => (
          <ToggleGroupItem key={role} id={role}>
            {labels.role[role]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p id={`${id}-hint`} className="text-sm text-muted-foreground">
        {value === "platform_owner"
          ? t("team.ownerText")
          : t("team.managerText")}
      </p>
    </div>
  )
}
