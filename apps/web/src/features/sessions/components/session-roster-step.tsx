import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import {
  bookingsCancel,
  bookingsList,
  seriesJoin,
  seriesPreview,
} from "@workspace/contracts/schedule"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"

import { SelectBox, SelectBoxOption } from "@/components/forms/select-box"
import { callOperation } from "@/lib/api/client"
import { useRefusalText, useRuleText } from "@/lib/refusal"
import {
  packagesQuery,
  packageTemplatesQuery,
} from "@/features/packages/api/queries"
import { peopleQuery } from "@/features/people/api/queries"

import { clockOf, dayLabel, weekdayClock } from "../api/program-format"
import { OptionCards, SwitchRow } from "@/components/desk/program-options"
import { Effects, Warning } from "@/components/desk/program-parts"
import {
  ProgramSheetBody,
  ProgramSheetFoot,
  ProgramSheetHead,
} from "@/components/desk/program-sheet"
import {
  fixedGroupOf,
  followingOf,
  type SessionSheetContext,
} from "./session-sheet-context"

const reasons = ["left", "time", "credits", "other"] as const

/**
 * "Sabit gruba üye ekle" and "Gruptan çıkar" (target `#oc-p-ro`): a member joins the
 * series from this session on, or leaves it and gets the credits of the coming sessions
 * back.
 */
export function SessionRosterStep({
  context,
  mode,
}: {
  context: SessionSheetContext
  mode: { add: true } | { add: false; personId: string; name: string }
}) {
  const { t } = useTranslation("center")
  const refusal = useRefusalText()
  const ruleText = useRuleText()
  const client = useQueryClient()
  const { session, center, locale } = context
  const tz = center.timeZone
  const lab = (utc: string) => dayLabel(utc, tz, locale)
  const coming = followingOf(context)
  const group = fixedGroupOf(context)
  const [personId, setPersonId] = useState<string | null>(null)
  const [why, setWhy] = useState("")
  const [notify, setNotify] = useState(true)

  const members =
    useQuery({
      ...peopleQuery({
        organizationId: center.organizationId,
        centerId: center.id,
        scope: "member",
        pageSize: 100,
      }),
      enabled: mode.add,
    }).data?.items ?? []
  const packages =
    useQuery({
      ...packagesQuery({ centerId: center.id }),
      enabled: mode.add,
    }).data?.items ?? []
  const templates =
    useQuery({
      ...packageTemplatesQuery(center.organizationId),
      enabled: mode.add,
    }).data?.items ?? []
  const previews = useQueries({
    queries: (mode.add ? members : []).map((m) => ({
      queryKey: ["sessions", "series-preview", session.id, m.id],
      queryFn: () =>
        callOperation(seriesPreview, {
          sessionId: session.id,
          personId: m.id,
          // The group starts at this session, as the sheet says.
          scope: "following",
        }),
      retry: false,
    })),
  })

  const packageOf = (memberId: string, preferred: string | undefined) => {
    const own = packages.filter(
      (p) => p.personId === memberId && p.status === "active"
    )
    const pkg = own.find((p) => p.id === preferred) ?? own[0]
    if (!pkg) return null
    const template = templates.find(
      (x) => x.id === pkg.templateId && x.version === pkg.templateVersion
    )
    return {
      name: template?.name ?? "",
      credits:
        pkg.creditsTotal === null ? null : pkg.creditsTotal - pkg.creditsUsed,
    }
  }

  const choices = members.map((m, index) => {
    const preview = previews[index]
    const eligibility = preview?.data?.eligibility
    const blocks: string[] = []
    if (group.some((g) => g.booking.personId === m.id)) {
      blocks.push(t("program.roster.already"))
    } else if (preview?.isError) blocks.push(refusal(preview.error))
    else if (eligibility && !eligibility.allowed) {
      blocks.push(ruleText(eligibility.reason))
    }
    const pkg = packageOf(m.id, eligibility?.packageIds[0])
    return {
      id: m.id,
      name: `${m.firstName} ${m.lastName}`,
      pkg,
      blocks,
      ready: preview?.isSuccess === true || preview?.isError === true,
    }
  })
  const chosen = choices.find((c) => c.id === personId)

  const join = useMutation({
    mutationFn: (id: string) =>
      callOperation(seriesJoin, {
        sessionId: session.id,
        personId: id,
        scope: "following",
        confirmFull: false,
      }),
    onSuccess: () => client.invalidateQueries(),
  })
  const leave = useMutation({
    mutationFn: async (id: string) => {
      const { items } = await callOperation(bookingsList, { personId: id })
      const ids = new Set(coming.map((s) => s.id))
      const ours = items.filter(
        (b) => ids.has(b.sessionId) && b.priority && b.status === "booked"
      )
      await Promise.all(
        ours.map((b) =>
          callOperation(bookingsCancel, { bookingId: b.id, leaveGroup: true })
        )
      )
      return ours.length
    },
    onSuccess: () => client.invalidateQueries(),
  })

  const full = session.booked >= session.capacity
  const capacity = `${String(session.booked + (mode.add ? 1 : -1))} / ${String(session.capacity)}`
  const notifyRow = {
    label: t("program.notifyRow"),
    value: notify ? t("program.email", { count: 1 }) : t("program.noSend"),
  }
  const every = weekdayClock(session.startsAt, tz, locale)
  let rows
  let error = ""
  if (mode.add) {
    if (full) {
      error = t("program.roster.full", {
        booked: session.booked,
        capacity: session.capacity,
      })
    }
    rows = chosen
      ? [
          {
            label: t("program.roster.group"),
            value: chosen.name,
            note: t("program.roster.groupNote", { when: every }),
          },
          {
            label: t("program.roster.booking"),
            value: t("program.roster.sessions", { count: coming.length }),
            note: t("program.roster.bookingNote", { count: coming.length }),
          },
          chosen.pkg?.credits === null || chosen.pkg === null
            ? {
                label: t("program.roster.credits"),
                value: t("program.roster.unlimited"),
                note: t("program.roster.unlimitedNote"),
              }
            : {
                label: t("program.roster.credits"),
                value: t("program.roster.held", { count: coming.length }),
                note: t("program.roster.left", {
                  from: chosen.pkg.credits,
                  to: chosen.pkg.credits - coming.length,
                }),
              },
          {
            label: t("program.roster.capacity"),
            value: capacity,
            note: t("program.roster.capacityNote"),
          },
          notifyRow,
        ]
      : [
          {
            label: t("program.roster.group"),
            value: "-",
            note: t("program.roster.pick"),
          },
          notifyRow,
        ]
  } else {
    rows = [
      {
        label: t("program.roster.group"),
        value: mode.name,
        note: t("program.roster.leaveNote", { count: coming.length }),
      },
      {
        label: t("program.roster.credits"),
        value: t("program.roster.returned", { count: coming.length }),
        note: t("program.roster.returnedNote"),
      },
      {
        label: t("program.roster.capacity"),
        value: capacity,
        note: t("program.roster.freedNote"),
      },
      notifyRow,
    ]
  }
  const failure = mode.add ? join.error : leave.error
  const pending = join.isPending || leave.isPending
  const canSave = mode.add
    ? chosen !== undefined && chosen.blocks.length === 0 && error === ""
    : why !== ""

  const save = () => {
    if (mode.add) {
      if (!chosen) return
      join.mutate(chosen.id, {
        onSuccess: ({ items }) => {
          context.done(
            t("program.roster.added", {
              name: chosen.name,
              count: items.length,
            })
          )
        },
      })
    } else {
      leave.mutate(mode.personId, {
        onSuccess: () => {
          context.done(t("program.roster.removed", { name: mode.name }))
        },
      })
    }
  }

  return (
    <>
      <ProgramSheetHead
        title={
          mode.add
            ? t("program.steps.rosterAdd")
            : t("program.steps.rosterRemove")
        }
        description={`${context.title} · ${lab(session.startsAt)}, ${clockOf(session.startsAt, tz, locale)} - ${clockOf(session.endsAt, tz, locale)} · ${context.names.room(session)}`}
      />
      <ProgramSheetBody>
        {mode.add ? (
          <OptionCards
            legend={t("program.roster.member")}
            value={personId}
            onChange={setPersonId}
            options={choices.map((c) => ({
              id: c.id,
              title: c.name,
              hint: [
                c.pkg === null
                  ? ""
                  : c.pkg.credits === null
                    ? c.pkg.name
                    : t("program.roster.package", {
                        name: c.pkg.name,
                        count: c.pkg.credits,
                      }),
                c.blocks[0] ?? "",
              ]
                .filter((x) => x !== "")
                .join(" · "),
              disabled: !c.ready || c.blocks.length > 0,
            }))}
          />
        ) : (
          <Field className="gap-1">
            <FieldLabel
              htmlFor="oc-ro-why"
              id="oc-ro-why-label"
              className="justify-between"
            >
              {t("program.cancel.why")}
              <span className="text-xs font-normal text-muted-foreground">
                {t("program.required")}
              </span>
            </FieldLabel>
            <SelectBox
              id="oc-ro-why"
              value={why}
              onChange={(value) => {
                setWhy(value)
              }}
            >
              <SelectBoxOption value="">
                {t("program.pickReason")}
              </SelectBoxOption>
              {reasons.map((r) => (
                <SelectBoxOption key={r} value={r}>
                  {t(`program.roster.reasons.${r}`)}
                </SelectBoxOption>
              ))}
            </SelectBox>
          </Field>
        )}
        <Effects title={t("program.effect")} rows={rows} />
        {error === "" && failure === null ? null : (
          <Warning>{error === "" ? refusal(failure) : error}</Warning>
        )}
        <SwitchRow
          title={t("program.roster.notify")}
          description={t("program.roster.notifyHint")}
          isSelected={notify}
          onChange={setNotify}
        />
      </ProgramSheetBody>
      <ProgramSheetFoot>
        <Button variant="outline" onPress={context.back}>
          {t("program.back")}
        </Button>
        <Button
          variant={mode.add ? "default" : "destructive"}
          isDisabled={!canSave || pending}
          onPress={save}
        >
          {mode.add
            ? t("program.roster.addSave")
            : t("program.roster.removeSave")}
        </Button>
      </ProgramSheetFoot>
    </>
  )
}
