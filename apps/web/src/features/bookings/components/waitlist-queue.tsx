import { useMutation } from "@tanstack/react-query"
import type { WaitlistEntry } from "@workspace/contracts/desk"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { FieldError } from "@workspace/ui/components/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { StateView } from "@workspace/ui/components/state-view"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { Link } from "@workspace/ui/components/link"

import { useRefusalText } from "@/lib/refusal"
import { useTicker } from "@/lib/use-now"

import { offerHours, offerPlaceMutation } from "../api/waitlists"

type Hours = (typeof offerHours)[number]

function formatIn(
  utc: string,
  timeZone: string,
  locale: string,
  withDay: boolean
) {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    ...(withDay ? { day: "numeric", month: "short" } : {}),
  }).format(new Date(utc))
}

/** Hours and minutes left on an offer, or null once it lapsed. */
function remaining(expiresAt: string, now: number) {
  const minutes = Math.ceil((Date.parse(expiresAt) - now) / 60_000)
  if (minutes <= 0) return null
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 }
}

/**
 * People waiting for upcoming sessions, first in line at the top (T21). A place
 * is offered for a limited time; the member accepts it in their own shell.
 */
export function WaitlistQueue({
  entries,
  timeZone,
  label,
  titleOf,
  hrefOf,
}: {
  entries: readonly WaitlistEntry[]
  timeZone: string
  label: string
  /** With these, each row names and links its session (the center-wide list). */
  titleOf?: (entry: WaitlistEntry) => string
  hrefOf?: (entry: WaitlistEntry) => string
}) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const refusal = useRefusalText()
  const offer = useMutation(offerPlaceMutation)
  const [hours, setHours] = useState<Hours>(6)
  const now = useTicker(30_000)
  const withSession = titleOf !== undefined

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 px-4 text-sm">
        <Select
          aria-label={t("waitlist.holdFor")}
          className="flex items-center gap-2"
          value={hours}
          onChange={(key) => {
            const next = offerHours.find((h) => h === key)
            if (next !== undefined) setHours(next)
          }}
        >
          <span className="text-muted-foreground">{t("waitlist.holdFor")}</span>
          <SelectTrigger size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {offerHours.map((h) => (
              <SelectItem key={h} id={h}>
                {t("waitlist.hours", { count: h })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-muted-foreground">
          {t("waitlist.howItWorks")}
        </span>
      </div>
      {offer.isError ? (
        <FieldError className="px-4">{refusal(offer.error)}</FieldError>
      ) : null}
      <Table aria-label={label} className="min-w-[40rem]">
        <TableHeader>
          <TableHead className="w-12">
            {t("waitlist.columns.position")}
          </TableHead>
          <TableHead isRowHeader>{t("waitlist.columns.member")}</TableHead>
          {withSession ? (
            <TableHead>{t("waitlist.columns.session")}</TableHead>
          ) : null}
          <TableHead>{t("waitlist.columns.joined")}</TableHead>
          <TableHead>{t("waitlist.columns.state")}</TableHead>
          <TableHead className="text-end">
            <span className="sr-only">{t("waitlist.columns.actions")}</span>
          </TableHead>
        </TableHeader>
        <TableBody
          items={entries.map((e) => ({ ...e, id: e.booking.id }))}
          renderEmptyState={() => (
            <StateView
              kind="empty"
              title={t("waitlist.empty")}
              description={t("waitlist.emptyText")}
            />
          )}
        >
          {(entry) => {
            const left = entry.offer
              ? remaining(entry.offer.expiresAt, now)
              : null
            return (
              <TableRow id={entry.booking.id}>
                <TableCell className="tabular-nums">{entry.position}</TableCell>
                <TableCell>
                  <span className="font-medium">{entry.name}</span>
                </TableCell>
                {withSession ? (
                  <TableCell>
                    <span className="flex flex-col">
                      {hrefOf === undefined ? (
                        <span>{titleOf(entry)}</span>
                      ) : (
                        <Link href={hrefOf(entry)} className="hover:underline">
                          {titleOf(entry)}
                        </Link>
                      )}
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {formatIn(
                          entry.session.startsAt,
                          timeZone,
                          locale,
                          true
                        )}
                      </span>
                    </span>
                  </TableCell>
                ) : null}
                <TableCell className="text-muted-foreground tabular-nums">
                  {formatIn(entry.booking.createdAt, timeZone, locale, true)}
                </TableCell>
                <TableCell>
                  {left === null ? (
                    <Badge variant="outline">{t("waitlist.waiting")}</Badge>
                  ) : (
                    <Badge>
                      {t("waitlist.offered", {
                        hours: left.hours,
                        minutes: left.minutes,
                      })}
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-end">
                  {left === null ? (
                    <Button
                      size="sm"
                      variant={entry.position === 1 ? "default" : "outline"}
                      isDisabled={offer.isPending}
                      onPress={() => {
                        offer.mutate({ bookingId: entry.booking.id, hours })
                      }}
                    >
                      {t("waitlist.offer")}
                    </Button>
                  ) : null}
                </TableCell>
              </TableRow>
            )
          }}
        </TableBody>
      </Table>
    </div>
  )
}
