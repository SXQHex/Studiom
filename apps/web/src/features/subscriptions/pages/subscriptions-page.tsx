import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Card, CardContent } from "@workspace/ui/components/card"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"

import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"

import { subscriptionsQuery, type SubscriptionStatus } from "../api/queries"
import { useSubscriptionLabels } from "../components/labels"
import { SubscriptionSheet } from "../components/subscription-sheet"
import { SubscriptionTable } from "../components/subscription-table"

const filters = ["all", "trialing", "active", "past_due"] as const
type Filter = (typeof filters)[number]

/** Platform › Abonelik › Abonelikler: who pays for what, until when. */
export function SubscriptionsPage() {
  const { t } = useTranslation(["platform", "nav"])
  const labels = useSubscriptionLabels()
  const [filter, setFilter] = useState<Filter>("all")
  const [openId, setOpenId] = useState<string | null>(null)
  const status: SubscriptionStatus | undefined =
    filter === "all" ? undefined : filter
  const query = useQuery(subscriptionsQuery(status))
  const title = t("nav:platform.subscriptions.pages.subscriptions")
  const open = query.data?.items.find(
    (r) => r.subscription.organizationId === openId
  )

  return (
    <PageBody>
      <PageHeader title={title} description={t("subscriptions.description")} />
      <ToggleGroup
        aria-label={t("subscriptions.filter")}
        variant="outline"
        size="sm"
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[filter]}
        onSelectionChange={(keys) => {
          const next = filters.find((f) => keys.has(f))
          if (next) setFilter(next)
        }}
        className="flex-wrap"
      >
        <ToggleGroupItem id="all">{t("subscriptions.all")}</ToggleGroupItem>
        <ToggleGroupItem id="trialing">
          {labels.status.trialing}
        </ToggleGroupItem>
        <ToggleGroupItem id="active">{labels.status.active}</ToggleGroupItem>
        <ToggleGroupItem id="past_due">
          {labels.status.past_due}
        </ToggleGroupItem>
      </ToggleGroup>
      <Card className="py-0">
        <CardContent className="px-0">
          <QueryState query={query}>
            {({ items }) => (
              <SubscriptionTable
                rows={items}
                label={title}
                onOpen={setOpenId}
              />
            )}
          </QueryState>
        </CardContent>
      </Card>
      <SubscriptionSheet
        row={open}
        onClose={() => {
          setOpenId(null)
        }}
      />
    </PageBody>
  )
}
