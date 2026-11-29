import { useQuery } from "@tanstack/react-query"
import { ArrowLeftIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import { LinkButton } from "@workspace/ui/components/button"
import { StateView } from "@workspace/ui/components/state-view"

import type { CenterScope } from "@/components/layouts/center-route"
import { PageBody } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { ApiRequestError } from "@/lib/api/client"

import { profileQuery } from "../api/queries"
import { ResendInvite } from "../components/invite-actions"
import { PersonProfile } from "../components/person-profile"

const membersHref = "/management/center/people/members"

/** Merkez › Kişiler › one member (T22): the profile with the desk's actions. */
export function MemberPage({
  scope,
  personId,
}: {
  scope: CenterScope
  personId: string
}) {
  const { t } = useTranslation(["center", "nav", "common"])
  const { organizationId, center } = scope
  const query = useQuery(profileQuery(organizationId, personId))
  const back = t("nav:center.people.pages.members")

  if (
    query.error instanceof ApiRequestError &&
    query.error.code === "not_found"
  ) {
    return (
      <StateView
        kind="notFound"
        headingLevel={1}
        title={t("members.notFound")}
        description={t("common:notFound.description")}
      >
        <LinkButton variant="outline" href={membersHref}>
          {back}
        </LinkButton>
      </StateView>
    )
  }

  return (
    <PageBody>
      <LinkButton
        variant="ghost"
        size="sm"
        href={membersHref}
        className="-ms-2 self-start"
      >
        <ArrowLeftIcon data-icon="inline-start" className="rtl:rotate-180" />
        {back}
      </LinkButton>
      <QueryState query={query}>
        {(profile) => (
          <PersonProfile
            profile={profile}
            organizationId={organizationId}
            centerId={center.id}
            timeZone={center.timeZone}
            sessionHref={(id) => `/management/center/program/sessions/${id}`}
            actions={
              <ResendInvite
                person={profile.person}
                organizationId={organizationId}
                size="default"
              />
            }
          />
        )}
      </QueryState>
    </PageBody>
  )
}
