import type { Center } from "@workspace/contracts/organization"
import type { RosterEntry, SessionDetail } from "@workspace/contracts/schedule"
import { CheckIcon, SearchIcon, UserPlusIcon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import { AddParticipantSheet } from "./add-participant-sheet"
import { Who } from "./session-desk-parts"
import { CardNote, Toolbar } from "@/components/desk/card-parts"
import { deskTable, placedOf, shortOf, useDeskText } from "./session-desk-text"

/** "Katılımcılar": the session's bookings, the cancelled ones faded. */
export function SessionPeoplePanel({
  detail,
  center,
  title,
  canBook,
  onDone,
}: {
  detail: SessionDetail
  center: Center
  title: string
  canBook: boolean
  onDone: (notice: string) => void
}) {
  const { t } = useTranslation("center")
  const text = useDeskText()
  const [search, setSearch] = useState("")
  const [adding, setAdding] = useState(false)
  const started = detail.attendance.startedAt !== null
  const wanted = search.trim().toLocaleLowerCase("tr")
  const rows = [
    ...placedOf(detail).map((entry) => ({
      id: entry.booking.id,
      entry,
      off: false,
    })),
    ...detail.cancelled.map((entry) => ({
      id: entry.booking.id,
      entry,
      off: true,
    })),
  ].filter(({ entry }) =>
    shortOf(entry.name).toLocaleLowerCase("tr").includes(wanted)
  )

  const mark = (entry: RosterEntry) => {
    if (!started) {
      return (
        <Badge variant="secondary" className="text-muted-foreground">
          {t("desk.attendance.notStarted")}
        </Badge>
      )
    }
    if (entry.booking.status === "attended") {
      return (
        <Badge variant="outline" className="text-success">
          <CheckIcon data-icon="inline-start" />
          {t("desk.attendance.attended")}
        </Badge>
      )
    }
    if (entry.booking.status === "no_show") {
      return (
        <Badge variant="outline" className="text-destructive">
          {t("desk.attendance.noShow")}
        </Badge>
      )
    }
    return (
      <Badge variant="secondary" className="text-muted-foreground">
        {t("desk.attendance.unmarked")}
      </Badge>
    )
  }

  return (
    <>
      <Toolbar>
        <div className="relative w-full min-[56.3125rem]:w-56">
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute start-2.5 top-2.5 size-4 text-muted-foreground"
          />
          <Input
            aria-label={t("desk.people.search")}
            placeholder={t("desk.people.search")}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
            }}
            className="h-8 ps-8"
          />
        </div>
        <CardNote>
          {t("desk.people.count", {
            booked: placedOf(detail).length,
            cancelled: detail.cancelled.length,
          })}
        </CardNote>
        {canBook ? (
          <Button
            size="sm"
            variant="outline"
            className="ms-auto"
            onPress={() => {
              setAdding(true)
            }}
          >
            <UserPlusIcon data-icon="inline-start" />
            {t("desk.people.add")}
          </Button>
        ) : null}
      </Toolbar>
      <div className={deskTable.wrap}>
        <Table aria-label={t("detail.tabs.people")} className={deskTable.table}>
          <TableHeader className={deskTable.header}>
            <TableHead isRowHeader className={deskTable.head}>
              {t("desk.people.columns.member")}
            </TableHead>
            <TableHead className={deskTable.head}>
              {t("desk.people.columns.category")}
            </TableHead>
            <TableHead className={deskTable.head}>
              {t("desk.people.columns.credits")}
            </TableHead>
            <TableHead className={deskTable.head}>
              {t("desk.people.columns.booking")}
            </TableHead>
            <TableHead className={deskTable.head}>
              {t("desk.people.columns.attendance")}
            </TableHead>
          </TableHeader>
          <TableBody
            items={rows}
            renderEmptyState={() => (
              <p className="py-6 text-start text-muted-foreground">
                {t("desk.people.empty")}
              </p>
            )}
          >
            {({ entry, off }) => (
              <TableRow
                id={entry.booking.id}
                className={`${deskTable.row} ${off ? "text-muted-foreground [&_[data-slot=avatar-fallback]]:text-muted-foreground" : ""}`}
              >
                <TableCell className={deskTable.cell}>
                  <Who name={entry.name} />
                </TableCell>
                <TableCell className={deskTable.cell}>
                  {text.role(entry.booking.role)}
                </TableCell>
                <TableCell
                  className={`${deskTable.cell} text-muted-foreground`}
                >
                  {text.credits(entry)}
                </TableCell>
                <TableCell className={deskTable.cell}>
                  {off ? (
                    <Badge
                      variant="secondary"
                      className="text-muted-foreground"
                    >
                      {t("desk.people.cancelled")}
                    </Badge>
                  ) : (
                    <span className="inline-flex flex-wrap gap-1">
                      <Badge variant="outline">{t("desk.people.booked")}</Badge>
                      {entry.overCapacity ? (
                        <Badge
                          variant="secondary"
                          className="text-muted-foreground"
                        >
                          {t("desk.people.over")}
                        </Badge>
                      ) : null}
                    </span>
                  )}
                </TableCell>
                <TableCell className={deskTable.cell}>
                  {off ? (
                    <span className="text-muted-foreground">-</span>
                  ) : (
                    mark(entry)
                  )}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {adding ? (
        <AddParticipantSheet
          detail={detail}
          center={center}
          title={title}
          onClose={() => {
            setAdding(false)
          }}
          onDone={(notice) => {
            setAdding(false)
            onDone(notice)
          }}
        />
      ) : null}
    </>
  )
}
