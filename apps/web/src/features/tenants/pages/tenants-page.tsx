import { useQuery } from "@tanstack/react-query"
import { SearchIcon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Card, CardContent } from "@workspace/ui/components/card"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"

import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { usePlatformRole } from "@/features/bindings/api/platform-role"

import {
  byTrialEnd,
  setupRequestsQuery,
  tenantsQuery,
  type TenantStatus,
} from "../api/queries"
import { CreateOrganization } from "../components/create-organization"
import { SetupQueue } from "../components/setup-queue"
import { TenantTable } from "../components/tenant-table"

/** Platform › Kiracılar: all organizations, or the ones in one status. */
export function TenantsPage({
  status,
}: {
  status?: Exclude<TenantStatus, "active">
}) {
  const { t } = useTranslation(["platform", "nav"])
  const [search, setSearch] = useState("")
  const query = useQuery(tenantsQuery(status, search.trim()))
  const all = status === undefined
  const requests = useQuery({ ...setupRequestsQuery, enabled: all })
  // Only the platform owner opens organizations; the backend checks again.
  const canCreate = usePlatformRole() === "platform_owner"
  const pages = {
    all: {
      title: t("nav:platform.tenants.pages.organizations"),
      text: t("tenants.organizationsText"),
    },
    trial: {
      title: t("nav:platform.tenants.pages.trials"),
      text: t("tenants.trialsText"),
    },
    suspended: {
      title: t("nav:platform.tenants.pages.suspended"),
      text: t("tenants.suspendedText"),
    },
  }
  const { title, text } = pages[status ?? "all"]

  return (
    <PageBody>
      <PageHeader title={title} description={text}>
        {all && canCreate ? <CreateOrganization /> : null}
      </PageHeader>
      {all && requests.data ? (
        <SetupQueue requests={requests.data.items} canCreate={canCreate} />
      ) : null}
      <InputGroup className="max-w-sm">
        <InputGroupAddon>
          <SearchIcon aria-hidden />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          aria-label={t("tenants.search")}
          placeholder={t("tenants.search")}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
          }}
        />
      </InputGroup>
      <Card className="py-0">
        <CardContent className="px-0">
          <QueryState query={query}>
            {({ items }) => (
              <TenantTable
                tenants={status === "trial" ? byTrialEnd(items) : items}
                variant={status === "trial" ? "trials" : "all"}
                label={title}
              />
            )}
          </QueryState>
        </CardContent>
      </Card>
    </PageBody>
  )
}
