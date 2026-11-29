import { useQuery } from "@tanstack/react-query"
import { useSearch } from "@tanstack/react-router"
import { ArrowLeftIcon, EyeIcon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { LinkButton } from "@workspace/ui/components/button"

import { CenterFilter } from "@/components/layouts/center-filter"
import { useCenterFilter } from "@/components/layouts/use-center-filter"
import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { useCurrentOrganization } from "@/features/organizations/api/current"

import { profileQuery } from "../api/queries"
import { PersonProfile } from "../components/person-profile"
import { PersonTable } from "../components/person-table"

const base = "/management/organization/oversight/people"

/**
 * Organizasyon › Gözetim › Kişiler (T34): one center's members, read-only. No
 * "all centers": it is a row-level page (ADR-002). Opening a person is written
 * to the access log by the backend (ADR-003), so the page says so.
 */
export function OversightPeoplePage() {
  return (
    <ManagementDrawnPage
      address={{ group: "organization", module: "oversight", page: "people" }}
    >
      <OversightPeople />
    </ManagementDrawnPage>
  )
}

function OversightPeople() {
  const { t } = useTranslation(["oversight", "nav"])
  const { organizationId } = useCurrentOrganization()
  const centers = useCenterFilter(organizationId, { allowAll: false })
  const { person }: { person?: string } = useSearch({ strict: false })
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  // Paging belongs to one center: a new center starts at page 1.
  const [pageCenter, setPageCenter] = useState(centers.center?.id)
  if (centers.center && centers.center.id !== pageCenter) {
    setPageCenter(centers.center.id)
    setPage(1)
  }
  const title = t("nav:organization.oversight.pages.people")
  const { center } = centers

  if (person !== undefined && center) {
    return (
      <PersonView
        organizationId={organizationId}
        personId={person}
        centerId={center.id}
        timeZone={center.timeZone}
        back={`${base}?center=${center.id}`}
        backLabel={title}
      />
    )
  }
  return (
    <PageBody>
      <PageHeader title={title} description={t("people.description")} />
      <CenterFilter state={centers} allowAll={false} />
      {center ? (
        <PersonTable
          key={center.id}
          organizationId={organizationId}
          centerId={center.id}
          scope="member"
          search={search}
          onSearchChange={(next) => {
            setSearch(next)
            setPage(1)
          }}
          account="all"
          page={page}
          onPageChange={setPage}
          label={title}
          hrefOf={(p) => `${base}?center=${center.id}&person=${p.id}`}
        />
      ) : null}
    </PageBody>
  )
}

function PersonView({
  organizationId,
  personId,
  centerId,
  timeZone,
  back,
  backLabel,
}: {
  organizationId: string
  personId: string
  centerId: string
  timeZone: string
  back: string
  backLabel: string
}) {
  const { t } = useTranslation("oversight")
  const query = useQuery(profileQuery(organizationId, personId))
  return (
    <PageBody>
      <LinkButton
        variant="ghost"
        size="sm"
        href={back}
        className="-ms-2 self-start"
      >
        <ArrowLeftIcon data-icon="inline-start" className="rtl:rotate-180" />
        {backLabel}
      </LinkButton>
      <p
        role="note"
        className="flex items-center gap-2 rounded-md border bg-muted/50 p-3 text-sm"
      >
        <EyeIcon aria-hidden className="size-4 shrink-0" />
        {t("people.accessNote")}
      </p>
      <QueryState query={query}>
        {(profile) => (
          <PersonProfile
            profile={profile}
            organizationId={organizationId}
            centerId={centerId}
            timeZone={timeZone}
            readOnly
          />
        )}
      </QueryState>
    </PageBody>
  )
}
