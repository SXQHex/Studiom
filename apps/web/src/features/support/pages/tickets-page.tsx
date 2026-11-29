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

import { supportTicketsQuery, type TicketStatus } from "../api/queries"
import { useSupportLabels } from "../components/labels"
import { TicketSheet } from "../components/ticket-sheet"
import { TicketTable } from "../components/ticket-table"

const filters = ["open", "answered", "closed", "all"] as const
type Filter = (typeof filters)[number]

/** Platform › Destek › Talepler: what tenants asked, and the way into their shell. */
export function TicketsPage() {
  const { t } = useTranslation(["platform", "nav"])
  const labels = useSupportLabels()
  const [filter, setFilter] = useState<Filter>("open")
  const [openId, setOpenId] = useState<string | null>(null)
  const status: TicketStatus | undefined = filter === "all" ? undefined : filter
  const query = useQuery(supportTicketsQuery(status))
  const title = t("nav:platform.support.pages.tickets")

  return (
    <PageBody>
      <PageHeader title={title} description={t("support.ticketsText")} />
      <ToggleGroup
        aria-label={t("support.filter")}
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
        <ToggleGroupItem id="open">{labels.status.open}</ToggleGroupItem>
        <ToggleGroupItem id="answered">
          {labels.status.answered}
        </ToggleGroupItem>
        <ToggleGroupItem id="closed">{labels.status.closed}</ToggleGroupItem>
        <ToggleGroupItem id="all">{t("support.all")}</ToggleGroupItem>
      </ToggleGroup>
      <Card className="py-0">
        <CardContent className="px-0">
          <QueryState query={query}>
            {({ items }) => (
              <TicketTable tickets={items} label={title} onOpen={setOpenId} />
            )}
          </QueryState>
        </CardContent>
      </Card>
      <TicketSheet
        ticket={query.data?.items.find((x) => x.id === openId)}
        onClose={() => {
          setOpenId(null)
        }}
      />
    </PageBody>
  )
}
