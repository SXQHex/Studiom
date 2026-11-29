import { useMutation, useQuery } from "@tanstack/react-query"
import type { DanceRole, Session } from "@workspace/contracts/schedule"
import { UserPlusIcon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog"
import {
  Field,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"

import { peopleQuery } from "@/features/people/api/queries"
import { useRefusalText } from "@/lib/refusal"

import { bookMutation } from "../api/queries"
import { useBookingLabels } from "./labels"

/**
 * Books a member into the session from the desk. The member's package pays;
 * a full session puts them on the waiting list when the plan has one.
 */
export function AddParticipant({
  session,
  organizationId,
  canWaitlist,
  full,
  freeSeat,
}: {
  session: Session
  organizationId: string
  canWaitlist: boolean
  full: boolean
  /** The first free station of a session with seat selection. */
  freeSeat: string | null
}) {
  const { t } = useTranslation(["center", "shell"])
  const refusal = useRefusalText()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [role, setRole] = useState<DanceRole>("leader")
  const roleBalance = session.options.roleCapacity !== null
  const book = useMutation(bookMutation)
  const labels = useBookingLabels()
  const query = search.trim()
  const people = useQuery({
    ...peopleQuery({
      organizationId,
      centerId: session.centerId,
      scope: "member",
      query,
      pageSize: 6,
    }),
    enabled: open && query.length >= 2,
  })
  const waitlist = full && canWaitlist

  return (
    <DialogTrigger
      isOpen={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) {
          setSearch("")
          book.reset()
        }
      }}
    >
      <Button variant="outline" size="sm">
        <UserPlusIcon data-icon="inline-start" />
        {waitlist ? t("roster.addToWaitlist") : t("roster.add")}
      </Button>
      <Dialog closeLabel={t("shell:close")} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {waitlist ? t("roster.addToWaitlist") : t("roster.add")}
          </DialogTitle>
          <DialogDescription>
            {waitlist ? t("roster.addFullText") : t("roster.addText")}
          </DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel htmlFor="participant-search">
            {t("roster.search")}
          </FieldLabel>
          <Input
            id="participant-search"
            type="search"
            autoComplete="off"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
            }}
          />
        </Field>
        {roleBalance ? (
          <FieldSet>
            <FieldLegend variant="label">{t("roster.role")}</FieldLegend>
            <ToggleGroup
              aria-label={t("roster.role")}
              variant="outline"
              spacing={0}
              selectionMode="single"
              disallowEmptySelection
              selectedKeys={[role]}
              onSelectionChange={(keys) => {
                const [key] = [...keys]
                if (key === "leader" || key === "follower") setRole(key)
              }}
            >
              <ToggleGroupItem id="leader">
                {labels.role.leader}
              </ToggleGroupItem>
              <ToggleGroupItem id="follower">
                {labels.role.follower}
              </ToggleGroupItem>
            </ToggleGroup>
          </FieldSet>
        ) : null}
        {freeSeat !== null && !waitlist ? (
          <p className="text-sm text-muted-foreground">
            {t("roster.seatGiven", { seat: freeSeat })}
          </p>
        ) : null}
        {book.isError ? <FieldError>{refusal(book.error)}</FieldError> : null}
        {query.length < 2 ? (
          <p className="text-sm text-muted-foreground">
            {t("roster.searchHint")}
          </p>
        ) : (
          <ul
            aria-label={t("roster.matches")}
            className="flex flex-col divide-y"
          >
            {(people.data?.items ?? []).map((person) => {
              const name = `${person.firstName} ${person.lastName}`
              return (
                <li
                  key={person.id}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {person.email}
                    </span>
                  </span>
                  <Button
                    size="sm"
                    aria-label={t("roster.bookFor", { name })}
                    isDisabled={book.isPending}
                    onPress={() => {
                      book.mutate(
                        {
                          sessionId: session.id,
                          personId: person.id,
                          waitlist,
                          ...(roleBalance ? { role } : {}),
                          ...(freeSeat !== null && !waitlist
                            ? { seat: freeSeat }
                            : {}),
                        },
                        {
                          onSuccess: () => {
                            setOpen(false)
                            setSearch("")
                          },
                        }
                      )
                    }}
                  >
                    {t("roster.book")}
                  </Button>
                </li>
              )
            })}
            {people.data?.items.length === 0 ? (
              <li className="py-2 text-sm text-muted-foreground">
                {t("roster.noMatch")}
              </li>
            ) : null}
          </ul>
        )}
      </Dialog>
    </DialogTrigger>
  )
}
