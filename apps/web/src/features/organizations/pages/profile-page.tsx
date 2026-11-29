import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"

import { profileQuery } from "../api/admin"
import { useCurrentOrganization } from "../api/current"
import { useChangedLine } from "../components/labels"
import { ProfileForm } from "../components/profile-form"

/**
 * Organizasyon › Organizasyon › Profil ve marka: how the organization appears
 * to members and visitors, and what its public page shows.
 */
export function ProfilePage() {
  return (
    <ManagementDrawnPage
      address={{
        group: "organization",
        module: "organizations",
        page: "profile",
      }}
    >
      <Profile />
    </ManagementDrawnPage>
  )
}

function Profile() {
  const { t } = useTranslation(["organization", "nav"])
  const organization = useCurrentOrganization()
  const query = useQuery(profileQuery(organization.organizationId))
  const changed = useChangedLine()

  return (
    <PageBody>
      <PageHeader
        title={t("nav:organization.organizations.pages.profile")}
        description={t("profile.description")}
      />
      <QueryState query={query}>
        {(profile) => (
          <ProfileForm
            profile={profile}
            eventsInPlan={organization.can("events")}
            savedLine={changed(profile)}
          />
        )}
      </QueryState>
    </PageBody>
  )
}
