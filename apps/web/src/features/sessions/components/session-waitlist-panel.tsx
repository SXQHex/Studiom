import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { Center } from "@workspace/contracts/organization"
import type { SessionDetail, WaitlistLine } from "@workspace/contracts/schedule"
import { UserPlusIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import { cancelBookingMutation } from "@/features/bookings/api/queries"
import { formatMoney } from "@/lib/intl"
import { useRefusalText } from "@/lib/refusal"
import { useTicker } from "@/lib/use-now"

import { clockOf } from "../api/program-format"
import { sessionQuery } from "../api/queries"
import { Who } from "./session-desk-parts"
import { CardFoot, CardNote, Toolbar } from "@/components/desk/card-parts"
import {
  dayClock,
  deskTable,
  placedOf,
  roleLoad,
  shortOf,
  useDeskText,
} from "./session-desk-text"
import { WaitlistAddSheet } from "./waitlist-add-sheet"

type Waitlist = NonNullable<SessionDetail["waitlist"]>

/**
 * "Bekleme listesi": the queue in order, the running offer with its countdown, and the
 * offers already settled. The system makes the offers; the desk adds and removes people.
 */
export function SessionWaitlistPanel({
  detail,
  waitlist,
  center,
  title,
  canManage,
  onDone,
}: {
  detail: SessionDetail
  waitlist: Waitlist
  center: Center
  title: string
  canManage: boolean
  onDone: (notice: string) => void
}) {
  const { t, i18n } = useTranslation(["center", "shell"])
  const locale = i18n.resolvedLanguage ?? i18n.language
  const text = useDeskText()
  const refusal = useRefusalText()
  const tz = center.timeZone
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<WaitlistLine | null>(null)
  const [error, setError] = useState("")
  const remove = useMutation(cancelBookingMutation)
  const queue = waitlist.lines.filter(
    (l) => l.status === "waiting" || l.status === "offered"
  )
  const settled = waitlist.lines.filter(
    (l) => l.status !== "waiting" && l.status !== "offered"
  )
  const offer = queue.find((l) => l.status === "offered")
  const { session } = detail
  const quota = session.options.roleCapacity
  const load = roleLoad(detail)
  const role = queue.find((l) => l.role !== null)?.role ?? null
  const until = (line: WaitlistLine) =>
    line.offer === null ? "" : clockOf(line.offer.expiresAt, tz, locale)

  const banner = offer
    ? t("desk.waitlist.offerOpen", {
        name: shortOf(offer.name),
        until: until(offer),
      })
    : quota !== null && role !== null
      ? t("desk.waitlist.noOfferRole", {
          role: text.role(role),
          taken: load[role],
          places: quota[role],
        })
      : t("desk.waitlist.noOffer", {
          taken: placedOf(detail).length,
          places: session.capacity,
        })
  const outcome: Record<
    "accepted" | "declined" | "expired" | "removed",
    { label: string; className: string; note: string }
  > = {
    accepted: {
      label: t("desk.waitlist.outcomes.accepted"),
      className: "text-success",
      note: t("desk.waitlist.notes.accepted"),
    },
    declined: {
      label: t("desk.waitlist.outcomes.declined"),
      className: "text-destructive",
      note: t("desk.waitlist.notes.declined"),
    },
    expired: {
      label: t("desk.waitlist.outcomes.expired"),
      className: "",
      note: t("desk.waitlist.notes.expired", { count: waitlist.offerMinutes }),
    },
    removed: {
      label: t("desk.waitlist.outcomes.removed"),
      className: "",
      note: t("desk.waitlist.notes.removed"),
    },
  }

  const removingIndex = removing ? queue.indexOf(removing) : -1
  const behind = queue.length - 1 - removingIndex

  return (
    <>
      <Toolbar>
        <CardNote>
          {t("desk.waitlist.count", { count: queue.length })}
          {offer ? t("desk.waitlist.openOffer") : ""}
        </CardNote>
        {canManage ? (
          <Button
            size="sm"
            variant="outline"
            className="ms-auto"
            onPress={() => {
              setAdding(true)
            }}
          >
            <UserPlusIcon data-icon="inline-start" />
            {t("desk.waitlist.add")}
          </Button>
        ) : null}
      </Toolbar>
      <p className="mx-5 mb-3 text-xs/normal text-muted-foreground">{banner}</p>
      <div className={deskTable.wrap}>
        <Table
          aria-label={t("detail.tabs.waitlist")}
          className={deskTable.table}
        >
          <TableHeader className={deskTable.header}>
            <TableHead className={`${deskTable.head} w-11`}>
              {t("desk.waitlist.columns.place")}
            </TableHead>
            <TableHead isRowHeader className={deskTable.head}>
              {t("desk.waitlist.columns.member")}
            </TableHead>
            <TableHead className={deskTable.head}>
              {t("desk.waitlist.columns.joined")}
            </TableHead>
            <TableHead className={deskTable.head}>
              {t("desk.waitlist.columns.status")}
            </TableHead>
            <TableHead className={deskTable.head}>
              <span className="sr-only">
                {t("desk.waitlist.columns.actions")}
              </span>
            </TableHead>
          </TableHeader>
          <TableBody
            items={queue.map((line) => ({ line, id: line.bookingId }))}
            renderEmptyState={() => (
              <p className="py-6 text-start text-muted-foreground">
                {t("desk.waitlist.empty")}
              </p>
            )}
          >
            {({ line }) => (
              <TableRow id={line.bookingId} className={deskTable.row}>
                <TableCell className={`${deskTable.cell} tabular-nums`}>
                  {queue.indexOf(line) + 1}
                </TableCell>
                <TableCell className={deskTable.cell}>
                  <Who name={line.name}>
                    <span className="grid">
                      <span>{line.name}</span>
                      <small className="text-xs/normal text-muted-foreground">
                        {[text.role(line.role), text.credits(line)]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </span>
                  </Who>
                </TableCell>
                <TableCell
                  className={`${deskTable.cell} text-muted-foreground tabular-nums`}
                >
                  {dayClock(line.joinedAt, tz, locale)}
                </TableCell>
                <TableCell className={deskTable.cell}>
                  {line.status === "offered" && line.offer !== null ? (
                    <>
                      <Badge variant="outline">
                        {t("desk.waitlist.offered")}
                      </Badge>
                      <small className="mt-0.5 block text-muted-foreground tabular-nums">
                        <Countdown
                          sessionId={detail.session.id}
                          expiresAt={line.offer.expiresAt}
                          until={until(line)}
                        />
                      </small>
                    </>
                  ) : (
                    <>
                      <Badge
                        variant="secondary"
                        className="text-muted-foreground"
                      >
                        {t("desk.waitlist.waiting")}
                      </Badge>
                      {line.hold === null ? null : (
                        <small className="mt-0.5 block text-destructive">
                          {t("desk.waitlist.noOfferHold")}
                        </small>
                      )}
                      {line.debt === null ? null : (
                        <small className="mt-0.5 block text-destructive">
                          {t("desk.waitlist.debt", {
                            amount: formatMoney(line.debt, locale),
                          })}
                        </small>
                      )}
                    </>
                  )}
                </TableCell>
                <TableCell className={deskTable.cell}>
                  {canManage ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onPress={() => {
                        setError("")
                        setRemoving(line)
                      }}
                    >
                      {t("desk.waitlist.remove")}
                    </Button>
                  ) : null}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <p className="px-5 pt-2 text-[0.8125rem] font-medium">
        {t("desk.waitlist.settled")}
      </p>
      <div className={deskTable.wrap}>
        <Table
          aria-label={t("desk.waitlist.settled")}
          className={deskTable.table}
        >
          <TableHeader className={deskTable.header}>
            <TableHead isRowHeader className={deskTable.head}>
              {t("desk.waitlist.columns.member")}
            </TableHead>
            <TableHead className={deskTable.head}>
              {t("desk.waitlist.columns.outcome")}
            </TableHead>
            <TableHead className={deskTable.head}>
              {t("desk.waitlist.columns.time")}
            </TableHead>
            <TableHead className={deskTable.head}>
              {t("desk.waitlist.columns.note")}
            </TableHead>
          </TableHeader>
          <TableBody
            items={settled.map((line) => ({ line, id: line.bookingId }))}
            renderEmptyState={() => (
              <p className="py-4 text-start text-muted-foreground">
                {t("desk.waitlist.noneSettled")}
              </p>
            )}
          >
            {({ line }) => {
              const o =
                line.status === "waiting" || line.status === "offered"
                  ? outcome.removed
                  : outcome[line.status]
              return (
                <TableRow id={line.bookingId} className={deskTable.row}>
                  <TableCell className={deskTable.cell}>
                    <Who name={line.name} />
                  </TableCell>
                  <TableCell className={deskTable.cell}>
                    <Badge
                      variant={o.className === "" ? "secondary" : "outline"}
                      className={
                        o.className === ""
                          ? "text-muted-foreground"
                          : o.className
                      }
                    >
                      {o.label}
                    </Badge>
                  </TableCell>
                  <TableCell
                    className={`${deskTable.cell} text-muted-foreground tabular-nums`}
                  >
                    {line.resolvedAt === null
                      ? ""
                      : dayClock(line.resolvedAt, tz, locale)}
                  </TableCell>
                  <TableCell
                    className={`${deskTable.cell} text-muted-foreground`}
                  >
                    {o.note}
                  </TableCell>
                </TableRow>
              )
            }}
          </TableBody>
        </Table>
      </div>
      <CardFoot>
        <CardNote>
          {t("desk.waitlist.hint", { count: waitlist.offerMinutes })}
        </CardNote>
      </CardFoot>
      {adding ? (
        <WaitlistAddSheet
          detail={detail}
          center={center}
          title={title}
          place={queue.length + 1}
          onClose={() => {
            setAdding(false)
          }}
          onDone={(notice) => {
            setAdding(false)
            onDone(notice)
          }}
        />
      ) : null}
      <Dialog
        isOpen={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null)
        }}
        closeLabel={t("shell:close")}
        showCloseButton={false}
        className="sm:max-w-md"
      >
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            {t("desk.waitlist.removeTitle")}
          </DialogTitle>
        </DialogHeader>
        {removing ? (
          <p className="text-muted-foreground">
            <b className="font-medium text-foreground">{removing.name}</b>{" "}
            {t("desk.waitlist.removeLead")}{" "}
            {removing.status === "offered"
              ? t("desk.waitlist.removeOffer")
              : behind > 0
                ? t("desk.waitlist.removeBehind", { count: behind })
                : t("desk.waitlist.removeLast")}{" "}
            {t("desk.waitlist.removeKeeps")}
          </p>
        ) : null}
        {error === "" ? null : (
          <p role="alert" className="text-[0.8125rem] text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            onPress={() => {
              setRemoving(null)
            }}
          >
            {t("desk.sheets.cancel")}
          </Button>
          <Button
            variant="outline"
            isDisabled={remove.isPending}
            className="border-[color-mix(in_oklab,var(--destructive)_40%,var(--input))] text-destructive hover:text-destructive"
            onPress={() => {
              if (!removing) return
              const name = shortOf(removing.name)
              remove.mutate(
                { bookingId: removing.bookingId },
                {
                  onSuccess: () => {
                    setRemoving(null)
                    onDone(t("desk.waitlist.removed", { name }))
                  },
                  onError: (e) => {
                    setError(refusal(e))
                  },
                }
              )
            }}
          >
            {t("desk.waitlist.removeConfirm")}
          </Button>
        </DialogFooter>
      </Dialog>
    </>
  )
}

/**
 * "Kalan 12:04 · son yanıt 14:30", ticking each second. At zero the session is read again:
 * the offer has ended as "Süresi doldu" and the place has gone to the next one.
 */
function Countdown({
  sessionId,
  expiresAt,
  until,
}: {
  sessionId: string
  expiresAt: string
  until: string
}) {
  const { t } = useTranslation("center")
  const client = useQueryClient()
  const now = useTicker(1000)
  const left = Math.max(0, Math.floor((Date.parse(expiresAt) - now) / 1000))
  const lapsed = left === 0
  useEffect(() => {
    if (lapsed)
      void client.invalidateQueries({
        queryKey: sessionQuery(sessionId).queryKey,
      })
  }, [client, lapsed, sessionId])
  const mmss = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`
  return (
    <>
      {t("desk.waitlist.left")}{" "}
      <b className="font-medium text-foreground">{mmss}</b>
      {" · "}
      {t("desk.waitlist.lastAnswer", { until })}
    </>
  )
}
