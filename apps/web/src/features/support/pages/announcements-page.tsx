import { useQuery } from "@tanstack/react-query"
import type { Announcement } from "@workspace/contracts/platform"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"

import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { plansQuery } from "@/features/capabilities/api/queries"
import { latestPlans } from "@/features/subscriptions/api/plans"

import { announcementsQuery } from "../api/announcements"
import { AnnouncementSheet } from "../components/announcement-sheet"
import { AnnouncementTable } from "../components/announcement-table"

const fresh = "new"

/** Platform › Destek › Duyurular: notices to every organization or to some plans. */
export function AnnouncementsPage() {
  const { t, i18n } = useTranslation(["platform", "nav"])
  const query = useQuery(announcementsQuery)
  const plans = latestPlans(useQuery(plansQuery).data?.items ?? [])
  const [openId, setOpenId] = useState<string | null>(null)
  const title = t("nav:platform.support.pages.announcements")
  const list = new Intl.ListFormat(i18n.resolvedLanguage ?? i18n.language, {
    type: "conjunction",
  })
  const audienceOf = (notice: Announcement) =>
    notice.planIds.length === 0
      ? t("announcements.everyone")
      : list.format(
          plans.filter((p) => notice.planIds.includes(p.id)).map((p) => p.name)
        )

  return (
    <PageBody>
      <PageHeader title={title} description={t("announcements.description")}>
        <Button
          onPress={() => {
            setOpenId(fresh)
          }}
        >
          {t("announcements.new")}
        </Button>
      </PageHeader>
      <Card className="py-0">
        <CardContent className="px-0">
          <QueryState query={query}>
            {({ items }) => (
              <AnnouncementTable
                announcements={items}
                audienceOf={audienceOf}
                label={title}
                onOpen={setOpenId}
              />
            )}
          </QueryState>
        </CardContent>
      </Card>
      <AnnouncementSheet
        open={openId !== null}
        announcement={query.data?.items.find((a) => a.id === openId)}
        plans={plans}
        audienceOf={audienceOf}
        onClose={() => {
          setOpenId(null)
        }}
      />
    </PageBody>
  )
}
