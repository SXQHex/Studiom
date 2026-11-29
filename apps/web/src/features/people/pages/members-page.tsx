import { useState } from "react"
import { useTranslation } from "react-i18next"

import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"

import type { CenterScope } from "@/components/layouts/center-route"
import { PageBody, PageHeader } from "@/components/layouts/page-header"

import { InviteMember, ResendInvite } from "../components/invite-actions"
import { usePeopleLabels } from "../components/labels"
import { PersonTable, type AccountFilter } from "../components/person-table"

const filters = ["all", "active", "invited", "none"] as const

/**
 * Merkez › Kişiler › Üyeler (T22): search first and paged. Invitations are a
 * filter of the same list, since they are the same people (prototype map).
 */
export function MembersPage({ scope }: { scope: CenterScope }) {
  const { t } = useTranslation(["center", "nav"])
  const labels = usePeopleLabels()
  const [search, setSearch] = useState("")
  const [account, setAccount] = useState<AccountFilter>("all")
  const [page, setPage] = useState(1)
  const { center, organizationId } = scope
  const title = t("nav:center.people.pages.members")

  return (
    <PageBody>
      <PageHeader title={title} description={t("members.description")}>
        <InviteMember centerId={center.id} />
      </PageHeader>
      <ToggleGroup
        aria-label={t("members.filter")}
        variant="outline"
        spacing={0}
        size="sm"
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[account]}
        onSelectionChange={(keys) => {
          const [key] = [...keys]
          const next = filters.find((f) => f === key)
          if (next) {
            setAccount(next)
            setPage(1)
          }
        }}
        className="flex-wrap"
      >
        {filters.map((filter) => (
          <ToggleGroupItem key={filter} id={filter}>
            {labels.filter[filter]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <PersonTable
        organizationId={organizationId}
        centerId={center.id}
        scope="member"
        search={search}
        onSearchChange={(next) => {
          setSearch(next)
          setPage(1)
        }}
        account={account}
        page={page}
        onPageChange={setPage}
        label={title}
        hrefOf={(person) => `/management/center/people/members/${person.id}`}
        renderActions={(person) => (
          <ResendInvite person={person} organizationId={organizationId} />
        )}
      />
    </PageBody>
  )
}
