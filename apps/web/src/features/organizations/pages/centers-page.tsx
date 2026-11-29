import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"

import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { LimitDialog } from "@/components/layouts/limit-dialog"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { limit } from "@/features/capabilities/api/capabilities"

import { centerRowsQuery } from "../api/admin"
import { useCurrentOrganization } from "../api/current"
import { CenterSheet, CenterTable, NewCenter } from "../components/center-list"

/**
 * Organizasyon › Organizasyon › Merkezler: every center, archived ones
 * included. A new one opens within the plan's quota (ADR-010).
 */
export function CentersPage() {
  return (
    <ManagementDrawnPage
      address={{
        group: "organization",
        module: "organizations",
        page: "centers",
      }}
    >
      <Centers />
    </ManagementDrawnPage>
  )
}

function Centers() {
  const { t } = useTranslation(["organization", "nav"])
  const { organizationId, capabilities } = useCurrentOrganization()
  const query = useQuery(centerRowsQuery(organizationId))
  const [openId, setOpenId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [limitOpen, setLimitOpen] = useState(false)
  const title = t("nav:organization.organizations.pages.centers")
  const usage = capabilities ? limit(capabilities, "centers") : null

  return (
    <PageBody>
      <PageHeader title={title} description={t("centers.description")}>
        <Button
          onPress={() => {
            if (usage?.reached) setLimitOpen(true)
            else setAdding(true)
          }}
        >
          {t("centers.add")}
        </Button>
      </PageHeader>
      {usage ? (
        <p className="text-sm text-muted-foreground tabular-nums">
          {usage.max === null
            ? t("centers.usageUnlimited", { count: usage.used })
            : t("centers.usage", { used: usage.used, max: usage.max })}
        </p>
      ) : null}
      <Card className="py-0">
        <CardContent className="px-0">
          <QueryState query={query}>
            {({ items }) => (
              <CenterTable centers={items} label={title} onOpen={setOpenId} />
            )}
          </QueryState>
        </CardContent>
      </Card>
      <CenterSheet
        center={query.data?.items.find((c) => c.id === openId)}
        onClose={() => {
          setOpenId(null)
        }}
        onLimit={() => {
          setOpenId(null)
          setLimitOpen(true)
        }}
      />
      <NewCenter
        organizationId={organizationId}
        isOpen={adding}
        onOpenChange={setAdding}
        onLimit={() => {
          setLimitOpen(true)
        }}
      />
      <LimitDialog
        isOpen={limitOpen}
        onOpenChange={setLimitOpen}
        title={t("centers.limitTitle")}
        description={t("centers.limitText", { max: usage?.max ?? 0 })}
      />
    </PageBody>
  )
}
