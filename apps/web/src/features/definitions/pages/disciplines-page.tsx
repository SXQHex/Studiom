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
import { useCurrentOrganization } from "@/features/organizations/api/current"

import { disciplinesQuery } from "../api/queries"
import { DisciplineSheet } from "../components/discipline-sheet"
import { DisciplineTable } from "../components/discipline-table"

/**
 * Organizasyon › Tanımlar › Disiplinler: what the organization teaches. A
 * discipline suggests the options of new sessions (ADR-004); the plan limits
 * how many are active (ADR-010).
 */
export function DisciplinesPage() {
  return (
    <ManagementDrawnPage
      address={{
        group: "organization",
        module: "definitions",
        page: "disciplines",
      }}
    >
      <Disciplines />
    </ManagementDrawnPage>
  )
}

function Disciplines() {
  const { t } = useTranslation(["organization", "nav"])
  const { organizationId, capabilities } = useCurrentOrganization()
  const query = useQuery(disciplinesQuery(organizationId))
  const [openId, setOpenId] = useState<string | null>(null)
  const [limitOpen, setLimitOpen] = useState(false)
  const title = t("nav:organization.definitions.pages.disciplines")
  const usage = capabilities ? limit(capabilities, "disciplines") : null
  const open =
    openId === "new"
      ? null
      : (query.data?.items.find((d) => d.id === openId) ?? null)

  return (
    <PageBody>
      <PageHeader title={title} description={t("disciplines.description")}>
        <Button
          onPress={() => {
            if (usage?.reached) setLimitOpen(true)
            else setOpenId("new")
          }}
        >
          {t("disciplines.add")}
        </Button>
      </PageHeader>
      {usage ? (
        <p className="text-sm text-muted-foreground tabular-nums">
          {usage.max === null
            ? t("disciplines.usageUnlimited", { count: usage.used })
            : t("disciplines.usage", { used: usage.used, max: usage.max })}
        </p>
      ) : null}
      <Card className="py-0">
        <CardContent className="px-0">
          <QueryState query={query}>
            {({ items }) => (
              <DisciplineTable
                disciplines={items}
                label={title}
                onOpen={setOpenId}
              />
            )}
          </QueryState>
        </CardContent>
      </Card>
      <DisciplineSheet
        organizationId={organizationId}
        discipline={open}
        isOpen={openId === "new" || open !== null}
        onClose={() => {
          setOpenId(null)
        }}
        onLimit={() => {
          setOpenId(null)
          setLimitOpen(true)
        }}
      />
      <LimitDialog
        isOpen={limitOpen}
        onOpenChange={setLimitOpen}
        title={t("disciplines.limitTitle")}
        description={t("disciplines.limitText", {
          max: usage?.max ?? 0,
        })}
      />
    </PageBody>
  )
}
