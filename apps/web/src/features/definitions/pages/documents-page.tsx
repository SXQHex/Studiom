import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Card, CardContent } from "@workspace/ui/components/card"

import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { useCurrentOrganization } from "@/features/organizations/api/current"

import { documentsQuery } from "../api/queries"
import {
  DocumentSheet,
  DocumentTable,
  NewDocument,
} from "../components/document-list"

/**
 * Organizasyon › Tanımlar › Belgeler: member documents and their versions. A
 * change waits as a draft until it is published as the next version.
 */
export function DocumentsPage() {
  return (
    <ManagementDrawnPage
      address={{
        group: "organization",
        module: "definitions",
        page: "documents",
      }}
    >
      <Documents />
    </ManagementDrawnPage>
  )
}

function Documents() {
  const { t } = useTranslation(["organization", "nav"])
  const { organizationId } = useCurrentOrganization()
  const query = useQuery(documentsQuery(organizationId))
  const [openId, setOpenId] = useState<string | null>(null)
  const title = t("nav:organization.definitions.pages.documents")

  return (
    <PageBody>
      <PageHeader title={title} description={t("documents.description")}>
        <NewDocument organizationId={organizationId} />
      </PageHeader>
      <Card className="py-0">
        <CardContent className="px-0">
          <QueryState query={query}>
            {({ items }) => (
              <DocumentTable
                documents={items}
                label={title}
                onOpen={setOpenId}
              />
            )}
          </QueryState>
        </CardContent>
      </Card>
      <DocumentSheet
        document={query.data?.items.find((d) => d.id === openId)}
        onClose={() => {
          setOpenId(null)
        }}
      />
    </PageBody>
  )
}
