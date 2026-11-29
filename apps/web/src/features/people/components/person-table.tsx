import { keepPreviousData, useQuery } from "@tanstack/react-query"
import type { Person } from "@workspace/contracts/person"
import { SearchIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-aria-components"
import { useTranslation } from "react-i18next"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { StateView } from "@workspace/ui/components/state-view"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { initialsOf } from "@workspace/ui/lib/initials"

import { QueryState } from "@/components/layouts/query-state"

import { peopleQuery } from "../api/queries"
import { usePeopleLabels } from "./labels"

export type AccountFilter = Person["accountStatus"] | "all"

const pageSize = 25

/** The account state of a person as a badge: active, invited, no account. */
export function AccountBadge({ status }: { status: Person["accountStatus"] }) {
  const labels = usePeopleLabels()
  return (
    <Badge
      variant={
        status === "active"
          ? "secondary"
          : status === "invited"
            ? "outline"
            : "ghost"
      }
    >
      {labels.account[status]}
    </Badge>
  )
}

/**
 * A searchable, paged list of people (T17). The search comes first: a center
 * has hundreds of members, so the list never loads them all at once.
 */
export function PersonTable({
  organizationId,
  centerId,
  scope,
  search,
  onSearchChange,
  account,
  page,
  onPageChange,
  label,
  hrefOf,
  renderActions,
}: {
  organizationId: string
  centerId?: string
  scope?: "member" | "instructor" | "center" | "organization"
  search: string
  onSearchChange: (search: string) => void
  account: AccountFilter
  page: number
  onPageChange: (page: number) => void
  label: string
  hrefOf?: (person: Person) => string
  /** Row actions, for example resending an invitation; hidden in read-only views. */
  renderActions?: (person: Person) => ReactNode
}) {
  const { t } = useTranslation("center")
  const query = useQuery({
    ...peopleQuery({
      organizationId,
      ...(centerId === undefined ? {} : { centerId }),
      ...(scope === undefined ? {} : { scope }),
      ...(search.trim() === "" ? {} : { query: search.trim() }),
      ...(account === "all" ? {} : { accountStatus: account }),
      page,
      pageSize,
    }),
    placeholderData: keepPreviousData,
  })

  return (
    <div className="flex flex-col gap-3">
      <InputGroup className="max-w-sm">
        <InputGroupAddon>
          <SearchIcon aria-hidden />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          aria-label={t("people.search")}
          placeholder={t("people.searchPlaceholder")}
          value={search}
          onChange={(e) => {
            onSearchChange(e.target.value)
          }}
        />
      </InputGroup>
      <QueryState query={query}>
        {({ items, total }) => {
          const pages = Math.max(1, Math.ceil(total / pageSize))
          const first = total === 0 ? 0 : (page - 1) * pageSize + 1
          const last = Math.min(total, page * pageSize)
          return (
            <>
              <div className="overflow-x-auto rounded-md border">
                <Table aria-label={label} className="min-w-[40rem]">
                  <TableHeader>
                    <TableHead isRowHeader>
                      {t("people.columns.name")}
                    </TableHead>
                    <TableHead>{t("people.columns.phone")}</TableHead>
                    <TableHead>{t("people.columns.account")}</TableHead>
                    <TableHead className="text-end">
                      <span className="sr-only">
                        {t("people.columns.actions")}
                      </span>
                    </TableHead>
                  </TableHeader>
                  <TableBody
                    items={items}
                    renderEmptyState={() => (
                      <StateView
                        kind="empty"
                        title={
                          search.trim() === ""
                            ? t("people.empty")
                            : t("people.noMatch")
                        }
                      />
                    )}
                  >
                    {(person) => {
                      const name = `${person.firstName} ${person.lastName}`
                      return (
                        <TableRow id={person.id}>
                          <TableCell>
                            <span className="flex items-center gap-3">
                              <Avatar aria-hidden>
                                <AvatarFallback>
                                  {initialsOf(name, "tr")}
                                </AvatarFallback>
                              </Avatar>
                              <span className="flex min-w-0 flex-col">
                                {hrefOf === undefined ? (
                                  <span className="font-medium">{name}</span>
                                ) : (
                                  <Link
                                    href={hrefOf(person)}
                                    className="font-medium hover:underline"
                                  >
                                    {name}
                                  </Link>
                                )}
                                <span className="truncate text-muted-foreground">
                                  {person.email}
                                </span>
                              </span>
                            </span>
                          </TableCell>
                          <TableCell className="tabular-nums">
                            {person.phone ?? (
                              <span className="text-muted-foreground">–</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <AccountBadge status={person.accountStatus} />
                          </TableCell>
                          <TableCell className="text-end">
                            {renderActions?.(person)}
                          </TableCell>
                        </TableRow>
                      )
                    }}
                  </TableBody>
                </Table>
              </div>
              <nav
                aria-label={t("people.pages")}
                className="flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                <span className="text-muted-foreground tabular-nums">
                  {t("people.range", { first, last, total })}
                </span>
                <span className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    isDisabled={page <= 1}
                    onPress={() => {
                      onPageChange(page - 1)
                    }}
                  >
                    {t("people.previous")}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    isDisabled={page >= pages}
                    onPress={() => {
                      onPageChange(page + 1)
                    }}
                  >
                    {t("people.next")}
                  </Button>
                </span>
              </nav>
            </>
          )
        }}
      </QueryState>
    </div>
  )
}
