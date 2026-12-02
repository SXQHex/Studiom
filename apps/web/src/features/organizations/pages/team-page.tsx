import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Status } from "@workspace/ui/components/status"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"

import { centerRowsQuery, teamQuery } from "../api/admin"
import { useCurrentOrganization } from "../api/current"
import {
  AssignManager,
  InviteManager,
  MemberSheet,
  RequestList,
  TeamTable,
} from "../components/team-list"

/**
 * Organizasyon › Organizasyon › Ekip: the owner, org. managers and center
 * managers. Appointing org. managers is the owner's alone; an org. manager
 * asks to manage a center and the owner decides (ADR-003).
 */
export function TeamPage() {
  return (
    <ManagementDrawnPage
      address={{ group: "organization", module: "organizations", page: "team" }}
    >
      <Team />
    </ManagementDrawnPage>
  )
}

function Team() {
  const { t } = useTranslation(["organization", "nav"])
  const { organizationId, isOwner, personId } = useCurrentOrganization()
  const team = useQuery(teamQuery(organizationId))
  const centers = useQuery(centerRowsQuery(organizationId))
  const [openId, setOpenId] = useState<string | null>(null)
  const [inviting, setInviting] = useState(false)
  const [assigning, setAssigning] = useState(false)
  const [requested, setRequested] = useState(false)
  const title = t("nav:organization.organizations.pages.team")
  const centerItems = centers.data?.items ?? []
  const members = team.data?.members ?? []

  return (
    <PageBody>
      <PageHeader title={title} description={t("team.description")}>
        <Button
          variant={isOwner ? "outline" : "default"}
          onPress={() => {
            setRequested(false)
            setAssigning(true)
          }}
        >
          {isOwner ? t("team.assignTitle") : t("team.requestTitle")}
        </Button>
        {isOwner ? (
          <Button
            onPress={() => {
              setInviting(true)
            }}
          >
            {t("team.invite")}
          </Button>
        ) : null}
      </PageHeader>
      {requested ? (
        <Status className="text-sm">{t("team.requestSent")}</Status>
      ) : null}
      <Card className="py-0">
        <CardContent className="px-0">
          <QueryState query={team}>
            {(data) => (
              <TeamTable
                members={data.members}
                centers={centerItems}
                label={title}
                onOpen={setOpenId}
              />
            )}
          </QueryState>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("team.requestsTitle")}</CardTitle>
          <CardDescription>
            {isOwner ? t("team.requestsOwnerText") : t("team.requestsText")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <QueryState query={team}>
            {(data) => (
              <RequestList
                requests={data.requests}
                centers={centerItems}
                isOwner={isOwner}
              />
            )}
          </QueryState>
        </CardContent>
      </Card>
      <MemberSheet
        member={members.find((m) => m.bindingId === openId)}
        centers={centerItems}
        isOwner={isOwner}
        onClose={() => {
          setOpenId(null)
        }}
      />
      {isOwner ? (
        <InviteManager
          organizationId={organizationId}
          isOpen={inviting}
          onOpenChange={setInviting}
        />
      ) : null}
      {assigning ? (
        <AssignManager
          organizationId={organizationId}
          members={members}
          centers={centerItems}
          isOwner={isOwner}
          personId={personId}
          isOpen={assigning}
          onOpenChange={setAssigning}
          onRequested={() => {
            setRequested(true)
          }}
        />
      ) : null}
    </PageBody>
  )
}
