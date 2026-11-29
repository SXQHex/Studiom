import { useQuery } from "@tanstack/react-query"
import {
  platformAuditAction,
  type PlatformAuditAction,
} from "@workspace/contracts/platform"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Card, CardContent } from "@workspace/ui/components/card"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"

import { platformAuditQuery } from "../api/queries"
import { AuditTable } from "../components/audit-table"
import { useAuditLabels } from "../components/labels"

const all = "all"

/** Platform › Sistem › Platform denetim kaydı: what the platform team did. */
export function AuditPage() {
  const { t } = useTranslation(["platform", "nav"])
  const actions = useAuditLabels()
  const [action, setAction] = useState<PlatformAuditAction | undefined>()
  const query = useQuery(platformAuditQuery(action))
  const title = t("nav:platform.system.pages.audit")

  return (
    <PageBody>
      <PageHeader title={title} description={t("audit.description")} />
      <Select
        className="flex w-full max-w-72 flex-col gap-2"
        value={action ?? all}
        onChange={(key) => {
          const next = platformAuditAction.safeParse(key)
          setAction(next.success ? next.data : undefined)
        }}
      >
        <Label>{t("audit.filter")}</Label>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem id={all}>{t("audit.all")}</SelectItem>
          {platformAuditAction.options.map((option) => (
            <SelectItem key={option} id={option}>
              {actions[option]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Card className="py-0">
        <CardContent className="px-0">
          <QueryState query={query}>
            {({ items }) => <AuditTable entries={items} label={title} />}
          </QueryState>
        </CardContent>
      </Card>
    </PageBody>
  )
}
