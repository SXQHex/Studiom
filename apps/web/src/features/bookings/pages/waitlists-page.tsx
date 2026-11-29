import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { Card, CardContent } from "@workspace/ui/components/card"

import type { CenterScope } from "@/components/layouts/center-route"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { useSessionNames } from "@/features/sessions/api/lookups"

import { waitlistsQuery } from "../api/waitlists"
import { WaitlistQueue } from "../components/waitlist-queue"

/**
 * Merkez › Program › Bekleme listeleri (T21, Pro and above): everyone waiting
 * for an upcoming session, soonest session first, with a timed place offer.
 */
export function WaitlistsPage({ scope }: { scope: CenterScope }) {
  const { t } = useTranslation(["center", "nav"])
  const { center, organizationId } = scope
  const query = useQuery(waitlistsQuery(center.id))
  const names = useSessionNames(organizationId, center.id)
  const title = t("nav:center.program.pages.waitlists")

  return (
    <PageBody>
      <PageHeader title={title} description={t("waitlist.description")} />
      <Card className="py-4">
        <CardContent className="overflow-x-auto px-0">
          <QueryState query={query}>
            {({ items }) => (
              <WaitlistQueue
                entries={items}
                timeZone={center.timeZone}
                label={title}
                titleOf={(entry) => names.title(entry.session)}
                hrefOf={(entry) =>
                  `/management/center/program/sessions/${entry.session.id}`
                }
              />
            )}
          </QueryState>
        </CardContent>
      </Card>
    </PageBody>
  )
}
