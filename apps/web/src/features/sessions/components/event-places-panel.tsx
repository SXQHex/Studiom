import { useMutation } from "@tanstack/react-query"
import type { EventDetail, EventPlace } from "@workspace/contracts/schedule"
import { UserPlusIcon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import { cancelEventPlaceMutation, payEventPlaceMutation } from "../api/events"
import type { ConfirmSpec } from "./event-confirm-dialog"
import { activeOf, type EventText } from "./event-desk-text"
import { EventRegisterSheet } from "./event-register-sheet"
import { ProgramSheet } from "@/components/desk/program-sheet"
import { Who } from "./session-desk-parts"
import { CardNote, Toolbar } from "@/components/desk/card-parts"
import { deskTable } from "./session-desk-text"

/**
 * "Katılımcılar" (target `[data-edp=kat]`): every place with the member's package, its
 * payment and attendance, taking an owed fee or cancelling a place, and adding one.
 */
export function EventPlacesPanel({
  detail,
  text,
  canManage,
  onConfirm,
  onDone,
}: {
  detail: EventDetail
  text: EventText
  canManage: boolean
  onConfirm: (spec: ConfirmSpec) => void
  onDone: (notice: string) => void
}) {
  const { t } = useTranslation("center")
  const { event, places, attendance } = detail
  const [adding, setAdding] = useState(false)
  const pay = useMutation(payEventPlaceMutation)
  const cancel = useMutation(cancelEventPlaceMutation)
  const active = activeOf(places)
  const open = event.status === "published" && canManage
  const full = event.capacity !== null && active.length >= event.capacity
  const cancelled = places.length - active.length
  const method = (m: EventPlace["method"]) =>
    m === "transfer"
      ? t("eventDesk.method.transfer")
      : m === "cash"
        ? t("eventDesk.method.cash")
        : m === "card"
          ? t("eventDesk.method.card")
          : ""

  const payment = (p: EventPlace) => {
    const amount = text.money(p.amount?.amountMinor ?? 0)
    if (p.payment === "free") {
      return (
        <Badge variant="secondary" className="text-muted-foreground">
          {t("events.free")}
        </Badge>
      )
    }
    if (p.payment === "paid") {
      return (
        <Badge variant="outline" className="text-success">
          {t("eventDesk.places.paid", { amount })}
        </Badge>
      )
    }
    return (
      <Badge variant="outline">{t("eventDesk.places.due", { amount })}</Badge>
    )
  }

  const mark = (p: EventPlace) => {
    if (p.status !== "active")
      return <span className="text-muted-foreground">-</span>
    if (attendance.actualStart === null || p.mark === null) {
      return (
        <Badge variant="secondary" className="text-muted-foreground">
          {attendance.actualStart === null
            ? t("desk.attendance.notStarted")
            : t("desk.attendance.unmarked")}
        </Badge>
      )
    }
    return p.mark === "attended" ? (
      <Badge variant="outline" className="text-success">
        {t("desk.attendance.attended")}
      </Badge>
    ) : (
      <Badge variant="outline" className="text-destructive">
        {t("desk.attendance.noShow")}
      </Badge>
    )
  }

  const openPay = (p: EventPlace) => {
    const amount = text.money(p.amount?.amountMinor ?? 0)
    onConfirm({
      title: t("eventDesk.pay.title"),
      lead: (
        <>
          <b className="font-medium text-foreground">{p.name}</b>
          {t("eventDesk.pay.lead", { title: event.title })}
        </>
      ),
      method: true,
      rows: [
        {
          label: t("eventDesk.pay.taken"),
          value: amount,
          note: t("eventDesk.pay.takenNote"),
        },
        {
          label: t("eventDesk.pay.debt"),
          value: `−${amount}`,
          note: t("eventDesk.pay.debtNote"),
        },
        {
          label: t("eventDesk.pay.state"),
          value: t("eventDesk.pay.stateValue"),
        },
      ],
      ok: t("eventDesk.pay.title"),
      run: async ({ method: m }) => {
        await pay.mutateAsync({ registrationId: p.id, method: m })
        return t("eventDesk.pay.done", { name: p.name, amount })
      },
    })
  }

  const openCancel = (p: EventPlace) => {
    const amount = text.money(p.amount?.amountMinor ?? 0)
    onConfirm({
      title: t("eventDesk.unregister.title"),
      lead: (
        <>
          <b className="font-medium text-foreground">{p.name}</b>
          {t("eventDesk.unregister.lead", { title: event.title })}
        </>
      ),
      rows: [
        {
          label: t("eventDesk.unregister.places"),
          value: `${String(active.length)} → ${String(active.length - 1)}`,
          note:
            event.capacity === null
              ? t("eventDesk.unregister.unlimited")
              : t("eventDesk.unregister.freed"),
        },
        p.payment === "paid"
          ? {
              label: t("eventDesk.unregister.payment"),
              value: t("eventDesk.unregister.paid", { amount }),
              note: t("eventDesk.unregister.paidNote"),
            }
          : p.payment === "due"
            ? {
                label: t("eventDesk.unregister.payment"),
                value: t("eventDesk.unregister.due", { amount }),
                note: t("eventDesk.unregister.dueNote"),
              }
            : {
                label: t("eventDesk.cancel.credit"),
                value: t("eventDesk.cancel.creditValue"),
                note: t("eventDesk.cancel.creditNote"),
              },
      ],
      why: true,
      ok: t("eventDesk.unregister.title"),
      danger: true,
      run: async ({ reason }) => {
        await cancel.mutateAsync({ registrationId: p.id, reason })
        return t("eventDesk.unregister.done", { name: p.name })
      },
    })
  }

  return (
    <>
      <Toolbar>
        <CardNote>
          {cancelled > 0
            ? t("eventDesk.places.countCancelled", {
                count: active.length,
                cancelled,
              })
            : t("eventDesk.places.count", { count: active.length })}
        </CardNote>
        <Button
          size="sm"
          variant="outline"
          className="ms-auto"
          isDisabled={!open || full}
          aria-description={
            event.status === "draft"
              ? t("eventDesk.places.afterPublish")
              : full
                ? t("eventDesk.places.full")
                : undefined
          }
          onPress={() => {
            setAdding(true)
          }}
        >
          <UserPlusIcon data-icon="inline-start" />
          {t("eventDesk.places.add")}
        </Button>
      </Toolbar>
      <div className={deskTable.wrap}>
        <Table
          aria-label={t("eventDesk.tabs.places")}
          className={`${deskTable.table} text-sm/normal`}
        >
          <TableHeader className={deskTable.header}>
            <TableHead isRowHeader className={deskTable.head}>
              {t("eventDesk.places.member")}
            </TableHead>
            <TableHead className={deskTable.head}>
              {t("eventDesk.places.credit")}
            </TableHead>
            <TableHead className={deskTable.head}>
              {t("eventDesk.places.payment")}
            </TableHead>
            <TableHead className={deskTable.head}>
              {t("eventDesk.places.attendance")}
            </TableHead>
            <TableHead className={deskTable.head}>
              <span className="sr-only">{t("eventDesk.places.actions")}</span>
            </TableHead>
          </TableHeader>
          <TableBody
            items={places}
            className="data-empty:h-auto"
            dependencies={[attendance, open, text]}
            renderEmptyState={() => (
              // The target's one cell is the row's last, so it sits at the end.
              <p className="border-t py-6 text-end text-muted-foreground">
                {event.status === "draft"
                  ? t("eventDesk.places.emptyDraft")
                  : t("eventDesk.places.empty")}
              </p>
            )}
          >
            {(p) => {
              const off = p.status !== "active"
              return (
                <TableRow
                  id={p.id}
                  className={`${deskTable.row} ${off ? "opacity-50" : ""}`}
                >
                  <TableCell className={deskTable.cell}>
                    <Who name={p.name}>
                      <span className="grid min-w-0 leading-[1.3]">
                        <span>{p.name}</span>
                        {p.warning === null || off ? null : (
                          <small className="text-xs/[1.3] text-destructive">
                            {p.warning}
                          </small>
                        )}
                      </span>
                    </Who>
                  </TableCell>
                  <TableCell
                    className={`${deskTable.cell} text-muted-foreground`}
                  >
                    {p.packageName ?? "-"}
                  </TableCell>
                  <TableCell className={deskTable.cell}>
                    {off ? (
                      <Badge
                        variant="secondary"
                        className="text-muted-foreground"
                      >
                        {t("events.status.cancelled")}
                      </Badge>
                    ) : (
                      <>
                        {payment(p)}
                        {p.method === null ? null : (
                          <span className="block text-xs/normal text-muted-foreground">
                            {method(p.method)}
                          </span>
                        )}
                      </>
                    )}
                  </TableCell>
                  <TableCell className={deskTable.cell}>{mark(p)}</TableCell>
                  <TableCell className={deskTable.cell}>
                    {!off && open && p.payment === "due" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onPress={() => {
                          openPay(p)
                        }}
                      >
                        {t("eventDesk.pay.title")}
                      </Button>
                    ) : null}{" "}
                    {!off && open ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onPress={() => {
                          openCancel(p)
                        }}
                      >
                        {t("eventDesk.unregister.title")}
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              )
            }}
          </TableBody>
        </Table>
      </div>
      <ProgramSheet
        isOpen={adding}
        onClose={() => {
          setAdding(false)
        }}
      >
        {adding ? (
          <EventRegisterSheet
            detail={detail}
            text={text}
            onClose={() => {
              setAdding(false)
            }}
            onDone={(notice) => {
              setAdding(false)
              onDone(notice)
            }}
          />
        ) : null}
      </ProgramSheet>
    </>
  )
}
