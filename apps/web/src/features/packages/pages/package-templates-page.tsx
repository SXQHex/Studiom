import { useQuery } from "@tanstack/react-query"
import { SearchIcon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"

import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { disciplinesQuery } from "@/features/definitions/api/queries"
import { centersQuery } from "@/features/organizations/api/queries"
import { useCurrentOrganization } from "@/features/organizations/api/current"

import { templateRowsQuery } from "../api/templates"
import { TemplateSheet } from "../components/template-sheet"
import { TemplateTable } from "../components/template-table"

const filters = ["active", "archived", "all"] as const
type StatusFilter = (typeof filters)[number]

/**
 * Organizasyon › Tanımlar › Paketler (T31): the templates the centers sell
 * (ADR-004). Centers only set the sale price; a change here is a new version
 * that applies to new sales only.
 */
export function PackageTemplatesPage() {
  return (
    <ManagementDrawnPage
      address={{
        group: "organization",
        module: "definitions",
        page: "packages",
      }}
    >
      <PackageTemplates />
    </ManagementDrawnPage>
  )
}

function PackageTemplates() {
  const { t } = useTranslation(["packages", "nav"])
  const organization = useCurrentOrganization()
  const { organizationId } = organization
  const query = useQuery(templateRowsQuery(organizationId))
  const disciplines =
    useQuery(disciplinesQuery(organizationId)).data?.items ?? []
  const centers = useQuery(centersQuery(organizationId)).data?.items ?? []
  const [openId, setOpenId] = useState<string | null>(null)
  const [status, setStatus] = useState<StatusFilter>("active")
  const [search, setSearch] = useState("")
  const title = t("nav:organization.definitions.pages.packages")
  const rows = query.data?.items ?? []
  const open =
    openId === "new" ? null : (rows.find((r) => r.id === openId) ?? null)
  const disciplineName = (id: string) =>
    disciplines.find((d) => d.id === id)?.name ?? ""
  const centerName = (id: string) =>
    centers.find((c) => c.id === id)?.name ?? ""
  const running = rows.reduce((sum, r) => sum + r.activeRights, 0)
  const selling = rows.filter((r) => r.status === "active").length
  const needle = search.trim().toLocaleLowerCase("tr")
  const filterLabel: Record<StatusFilter, string> = {
    active: t("filter.active"),
    archived: t("filter.archived"),
    all: t("filter.all"),
  }

  return (
    <PageBody>
      <PageHeader title={title} description={t("description")}>
        <Button
          onPress={() => {
            setOpenId("new")
          }}
        >
          {t("add")}
        </Button>
      </PageHeader>
      {query.data ? (
        <p className="text-sm text-muted-foreground tabular-nums">
          {t("summary", { count: selling, rights: running })}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <InputGroup className="max-w-72">
          <InputGroupAddon>
            <SearchIcon aria-hidden />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            aria-label={t("search")}
            placeholder={t("search")}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
            }}
          />
        </InputGroup>
        <ToggleGroup
          aria-label={t("statusFilter")}
          variant="outline"
          spacing={0}
          size="sm"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[status]}
          onSelectionChange={(keys) => {
            const next = filters.find((f) => keys.has(f))
            if (next) setStatus(next)
          }}
        >
          {filters.map((filter) => (
            <ToggleGroupItem key={filter} id={filter}>
              {filterLabel[filter]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <Card className="py-0">
        <CardContent className="px-0">
          <QueryState query={query}>
            {({ items }) => (
              <TemplateTable
                templates={items
                  .filter((r) => status === "all" || r.status === status)
                  .filter((r) =>
                    r.name.toLocaleLowerCase("tr").includes(needle)
                  )}
                label={title}
                disciplineName={disciplineName}
                centerName={centerName}
                onOpen={setOpenId}
              />
            )}
          </QueryState>
        </CardContent>
      </Card>
      <TemplateSheet
        organizationId={organizationId}
        template={open}
        isOpen={openId === "new" || open !== null}
        disciplines={disciplines.filter(
          (d) => d.status === "active" || open?.disciplineIds.includes(d.id)
        )}
        centers={centers.filter((c) => c.status === "active")}
        canFreeze={organization.can("freeze")}
        onClose={() => {
          setOpenId(null)
        }}
      />
    </PageBody>
  )
}
