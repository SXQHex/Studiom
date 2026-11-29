import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Card, CardContent } from "@workspace/ui/components/card"

import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { usePlatformRole } from "@/features/bindings/api/platform-role"

import { platformTeamQuery } from "../api/team"
import { InviteMember } from "../components/invite-member"
import { MemberSheet } from "../components/member-sheet"
import { TeamTable } from "../components/team-table"

/**
 * Platform › Sistem › Platform ekibi: the whole team sees who is in it; only the
 * platform owner invites, changes roles and removes (ADR-003).
 */
export function TeamPage() {
  const { t } = useTranslation(["platform", "nav"])
  const query = useQuery(platformTeamQuery)
  const owner = usePlatformRole() === "platform_owner"
  const [openId, setOpenId] = useState<string | null>(null)
  const title = t("nav:platform.system.pages.team")

  return (
    <PageBody>
      <PageHeader title={title} description={t("team.description")}>
        {owner ? <InviteMember /> : null}
      </PageHeader>
      <Card className="py-0">
        <CardContent className="px-0">
          <QueryState query={query}>
            {({ items }) => (
              <TeamTable members={items} label={title} onOpen={setOpenId} />
            )}
          </QueryState>
        </CardContent>
      </Card>
      <MemberSheet
        member={query.data?.items.find((m) => m.bindingId === openId)}
        canManage={owner}
        onClose={() => {
          setOpenId(null)
        }}
      />
    </PageBody>
  )
}
