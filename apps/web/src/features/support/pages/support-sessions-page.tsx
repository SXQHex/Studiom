import { useQuery } from "@tanstack/react-query"
import { supportSessionMinutes } from "@workspace/contracts/platform"
import { useTranslation } from "react-i18next"

import { Card, CardContent } from "@workspace/ui/components/card"

import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"

import { supportSessionsQuery } from "../api/queries"
import { SessionTable } from "../components/session-table"

/** Platform › Destek › Destek oturumları: every time the team went into a tenant. */
export function SupportSessionsPage() {
  const { t } = useTranslation(["platform", "nav"])
  const query = useQuery(supportSessionsQuery)
  const title = t("nav:platform.support.pages.supportSessions")

  return (
    <PageBody>
      <PageHeader
        title={title}
        description={t("support.sessionsText", {
          minutes: supportSessionMinutes,
        })}
      />
      <Card className="py-0">
        <CardContent className="px-0">
          <QueryState query={query}>
            {({ items }) => <SessionTable sessions={items} label={title} />}
          </QueryState>
        </CardContent>
      </Card>
    </PageBody>
  )
}
