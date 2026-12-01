import type { SessionDetail } from "@workspace/contracts/schedule"
import { useTranslation } from "react-i18next"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { initialsOf } from "@workspace/ui/lib/initials"

import { numberEnding } from "@/lib/tr-suffix"

import { placedOf, roleLoad, shortOf, useDeskText } from "./session-desk-text"

/** "Kontenjan" (target `.seats`, `.cats`): the places taken and left, per category. */
export function SessionSeats({ detail }: { detail: SessionDetail }) {
  const { t, i18n } = useTranslation("center")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const text = useDeskText()
  const { session } = detail
  const total = session.capacity
  const taken = placedOf(detail).length
  const held = Math.min(taken, total)
  const load = roleLoad(detail)
  const quota = session.options.roleCapacity
  const free =
    taken > total
      ? t("desk.seats.over", { count: taken - total })
      : taken === total
        ? t("desk.seats.full")
        : t("desk.seats.free", { count: total - taken })

  return (
    <Card className="gap-0 py-0">
      <div className="px-5 pt-4">
        <h2 className="text-base/[1.4] font-semibold tracking-[-0.01em]">
          {t("desk.seats.title")}
        </h2>
      </div>
      <div className="px-5 pt-3.5 pb-4">
        <p className="text-[2rem] leading-[1.1] font-semibold tracking-[-0.02em] tabular-nums">
          {taken}
          <span className="text-[1.1rem] font-normal text-muted-foreground">
            {" "}
            / {total}
          </span>
        </p>
        <p className="mb-3 text-muted-foreground">
          {free}
          {load.held === null ? "" : t("desk.seats.holding")}
        </p>
        <span className="sr-only">
          {t("desk.seats.label", {
            total,
            held,
            of: locale.startsWith("tr") ? numberEnding(held, "accusative") : "",
          })}
        </span>
        <div aria-hidden className="grid grid-cols-12 gap-1">
          {Array.from({ length: total }, (_, i) => (
            <i
              key={i}
              className={`h-7 rounded-[0.3125rem] ${
                i < held
                  ? "bg-primary"
                  : "shadow-[inset_0_0_0_1.5px_var(--primary)]"
              }`}
            />
          ))}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-x-3.5 gap-y-1 text-xs/normal text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <i className="inline-block size-2.5 rounded-[0.1875rem] bg-primary" />
            {t("desk.seats.held", { n: taken })}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="inline-block size-2.5 rounded-[0.1875rem] shadow-[inset_0_0_0_1.5px_var(--primary)]" />
            {t("desk.seats.empty", { n: Math.max(0, total - taken) })}
          </span>
        </div>
        {quota === null ? null : (
          <div className="mt-4 grid gap-2.5 border-t pt-3.5">
            {(["leader", "follower"] as const).map((role) => {
              const n = load[role]
              const places = quota[role]
              return (
                <div key={role}>
                  <div className="mb-1 flex justify-between text-[0.8125rem]">
                    <span>{text.role(role)}</span>
                    <span
                      className={`tabular-nums ${n > places ? "text-destructive" : ""}`}
                    >
                      {n} / {places}
                    </span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                    <i
                      className="block h-full rounded-full bg-primary"
                      style={{
                        width: `${String(places === 0 ? 0 : Math.min(100, Math.round((n / places) * 100)))}%`,
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
        <p className="mt-3 text-xs/normal text-muted-foreground">
          {t("desk.seats.hint")}
        </p>
      </div>
    </Card>
  )
}

/** The session's teacher, with "Değiştir" opening the teacher step. */
export function SessionTeacher({
  name,
  canChange,
  onChange,
}: {
  name: string
  canChange: boolean
  onChange: () => void
}) {
  const { t } = useTranslation("center")
  return (
    <Card className="gap-0 py-0">
      <div className="flex items-center gap-3 px-5 pt-3.5 pb-4">
        <Avatar aria-hidden>
          <AvatarFallback className="text-foreground">
            {initialsOf(name, "tr")}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <b className="font-medium">{shortOf(name)}</b>
          <p className="text-[0.8125rem] text-muted-foreground">
            {t("desk.teacher")}
          </p>
        </div>
        {canChange ? (
          <Button size="sm" variant="ghost" onPress={onChange}>
            {t("desk.change")}
          </Button>
        ) : null}
      </div>
    </Card>
  )
}
