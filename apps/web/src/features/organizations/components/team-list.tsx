import type {
  AssignmentRequest,
  CenterRow,
  TeamMember,
} from "@workspace/contracts/organization-admin"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Status } from "@workspace/ui/components/status"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  Sheet,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { StateView } from "@workspace/ui/components/state-view"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { Textarea } from "@workspace/ui/components/textarea"

import {
  useAssignCenterManager,
  useDecideRequest,
  useInviteOrgManager,
  useRemoveTeamMember,
} from "../api/admin"
import { OptionSelect } from "./fields"
import { useOrganizationLabels, useRefusal } from "./labels"

function useDate() {
  const { i18n } = useTranslation()
  const format = new Intl.DateTimeFormat(
    i18n.resolvedLanguage ?? i18n.language,
    { dateStyle: "medium" }
  )
  return (iso: string) => format.format(new Date(iso))
}

/** Everyone with an organization or center-manager role; choosing a row opens it. */
export function TeamTable({
  members,
  centers,
  label,
  onOpen,
}: {
  members: readonly TeamMember[]
  centers: readonly CenterRow[]
  label: string
  onOpen: (bindingId: string) => void
}) {
  const { t } = useTranslation("organization")
  const { role } = useOrganizationLabels()
  const date = useDate()
  const centerName = (id: string | null) =>
    centers.find((c) => c.id === id)?.name ?? null
  return (
    <Table
      aria-label={label}
      className="min-w-[44rem]"
      onRowAction={(key) => {
        onOpen(String(key))
      }}
    >
      <TableHeader>
        <TableHead isRowHeader>{t("team.columns.name")}</TableHead>
        <TableHead>{t("team.columns.role")}</TableHead>
        <TableHead>{t("team.columns.center")}</TableHead>
        <TableHead>{t("team.columns.since")}</TableHead>
      </TableHeader>
      <TableBody
        items={members.map((m) => ({ ...m, id: m.bindingId }))}
        renderEmptyState={() => (
          <StateView kind="empty" title={t("team.empty")} />
        )}
      >
        {(m) => (
          <TableRow id={m.id}>
            <TableCell>
              <div className="flex flex-col">
                <span className="font-medium">{m.name}</span>
                <span className="text-muted-foreground">{m.email}</span>
              </div>
            </TableCell>
            <TableCell>
              <div className="flex flex-wrap gap-1">
                <Badge variant={m.role === "owner" ? "default" : "secondary"}>
                  {role[m.role]}
                </Badge>
                {m.status === "invited" ? (
                  <Badge variant="outline">{t("team.invited")}</Badge>
                ) : null}
                {m.selfAssigned ? (
                  <Badge variant="outline">{t("team.selfAssigned")}</Badge>
                ) : null}
              </div>
            </TableCell>
            <TableCell>
              {centerName(m.centerId) ?? (
                <span className="text-muted-foreground">
                  {t("team.allCenters")}
                </span>
              )}
            </TableCell>
            <TableCell className="tabular-nums">{date(m.since)}</TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}

/** One member: role, center and, for the owner, removal (never of the owner). */
export function MemberSheet({
  member,
  centers,
  isOwner,
  onClose,
}: {
  member: TeamMember | undefined
  centers: readonly CenterRow[]
  isOwner: boolean
  onClose: () => void
}) {
  const { t } = useTranslation(["organization", "shell"])
  const { role } = useOrganizationLabels()
  const refusal = useRefusal()
  const date = useDate()
  const remove = useRemoveTeamMember()
  const [confirming, setConfirming] = useState(false)
  const center = centers.find((c) => c.id === member?.centerId)
  const close = () => {
    remove.reset()
    setConfirming(false)
    onClose()
  }
  return (
    <Sheet
      isOpen={member !== undefined}
      onOpenChange={(open) => {
        if (!open) close()
      }}
      closeLabel={t("shell:close")}
      className="sm:max-w-md"
    >
      {member ? (
        <>
          <SheetHeader>
            <SheetTitle>{member.name}</SheetTitle>
            <SheetDescription>{member.email}</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-4 px-4 text-sm">
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
              <dt className="text-muted-foreground">
                {t("team.columns.role")}
              </dt>
              <dd>{role[member.role]}</dd>
              <dt className="text-muted-foreground">
                {t("team.columns.center")}
              </dt>
              <dd>{center?.name ?? t("team.allCenters")}</dd>
              <dt className="text-muted-foreground">
                {t("team.columns.since")}
              </dt>
              <dd className="tabular-nums">{date(member.since)}</dd>
            </dl>
            {member.selfAssigned ? (
              <p className="text-muted-foreground">
                {t("team.selfAssignedText")}
              </p>
            ) : null}
            {member.role === "owner" ? (
              <p className="text-muted-foreground">{t("team.ownerText")}</p>
            ) : null}
            {confirming ? (
              <Status className="block">
                {member.role === "center_manager"
                  ? t("team.removeCenterText", { name: member.name })
                  : t("team.removeText", { name: member.name })}
              </Status>
            ) : null}
            {remove.isError ? (
              <FieldError>{refusal(remove.error)}</FieldError>
            ) : null}
          </div>
          {isOwner && member.role !== "owner" ? (
            <SheetFooter className="flex-row flex-wrap gap-2">
              {confirming ? (
                <>
                  <Button
                    variant="outline"
                    onPress={() => {
                      setConfirming(false)
                    }}
                  >
                    {t("team.cancel")}
                  </Button>
                  <Button
                    variant="destructive"
                    isPending={remove.isPending}
                    onPress={() => {
                      remove.mutate(
                        { bindingId: member.bindingId },
                        { onSuccess: close }
                      )
                    }}
                  >
                    {t("team.removeConfirm")}
                  </Button>
                </>
              ) : (
                <Button
                  variant="destructive"
                  onPress={() => {
                    setConfirming(true)
                  }}
                >
                  {t("team.remove")}
                </Button>
              )}
            </SheetFooter>
          ) : null}
        </>
      ) : null}
    </Sheet>
  )
}

/** Owner only: an org. manager joins by an e-mailed invitation (ADR-003). */
export function InviteManager({
  organizationId,
  isOpen,
  onOpenChange,
}: {
  organizationId: string
  isOpen: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { t } = useTranslation(["organization", "shell"])
  const refusal = useRefusal()
  const invite = useInviteOrgManager()
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const valid =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) invite.reset()
        onOpenChange(open)
      }}
      closeLabel={t("shell:close")}
      className="sm:max-w-md"
    >
      <DialogHeader>
        <DialogTitle>{t("team.invite")}</DialogTitle>
        <DialogDescription>{t("team.inviteText")}</DialogDescription>
      </DialogHeader>
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="invite-first">
              {t("team.firstName")}
            </FieldLabel>
            <Input
              id="invite-first"
              autoComplete="off"
              value={firstName}
              onChange={(event) => {
                setFirstName(event.target.value)
              }}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="invite-last">{t("team.lastName")}</FieldLabel>
            <Input
              id="invite-last"
              autoComplete="off"
              value={lastName}
              onChange={(event) => {
                setLastName(event.target.value)
              }}
            />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="invite-email">{t("team.email")}</FieldLabel>
          <Input
            id="invite-email"
            type="email"
            autoComplete="off"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
            }}
          />
        </Field>
        {invite.isError ? (
          <FieldError>{refusal(invite.error)}</FieldError>
        ) : null}
      </FieldGroup>
      <DialogFooter closeLabel={t("team.cancel")}>
        <Button
          isPending={invite.isPending}
          isDisabled={!valid}
          onPress={() => {
            invite.mutate(
              {
                organizationId,
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                email: email.trim(),
              },
              {
                onSuccess: () => {
                  setFirstName("")
                  setLastName("")
                  setEmail("")
                  onOpenChange(false)
                },
              }
            )
          }}
        >
          {t("team.inviteSend")}
        </Button>
      </DialogFooter>
    </Dialog>
  )
}

/**
 * Makes someone a center's manager. The owner picks anyone on the team,
 * themselves included; an org. manager can only ask for themselves, and the
 * owner decides (ADR-003).
 */
export function AssignManager({
  organizationId,
  members,
  centers,
  isOwner,
  personId,
  isOpen,
  onOpenChange,
  onRequested,
}: {
  organizationId: string
  members: readonly TeamMember[]
  centers: readonly CenterRow[]
  isOwner: boolean
  personId: string
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onRequested: () => void
}) {
  const { t } = useTranslation(["organization", "shell"])
  const refusal = useRefusal()
  const assign = useAssignCenterManager()
  const active = centers.filter((c) => c.status === "active")
  const people = [
    ...new Map(members.map((m) => [m.personId, m.name])).entries(),
  ].map(([id, name]) => ({
    id,
    label: id === personId ? t("team.me", { name }) : name,
  }))
  const [centerId, setCenterId] = useState(active[0]?.id ?? "")
  const [chosen, setChosen] = useState(personId)
  const [previous, setPrevious] = useState<"staff" | "remove">("staff")
  const [note, setNote] = useState("")
  const center = active.find((c) => c.id === centerId)
  const target = isOwner ? chosen : personId
  const asks = !isOwner

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) assign.reset()
        onOpenChange(open)
      }}
      closeLabel={t("shell:close")}
      className="sm:max-w-md"
    >
      <DialogHeader>
        <DialogTitle>
          {asks ? t("team.requestTitle") : t("team.assignTitle")}
        </DialogTitle>
        <DialogDescription>
          {asks ? t("team.requestText") : t("team.assignText")}
        </DialogDescription>
      </DialogHeader>
      {active.length === 0 ? (
        <StateView kind="empty" title={t("team.noCenters")} />
      ) : (
        <FieldGroup>
          <OptionSelect
            label={t("team.columns.center")}
            value={centerId}
            options={active.map((c) => ({ id: c.id, label: c.name }))}
            onChange={setCenterId}
            hint={
              center?.managerName
                ? t("team.currentManager", { name: center.managerName })
                : t("team.noManagerYet")
            }
          />
          {isOwner ? (
            <OptionSelect
              label={t("team.person")}
              value={chosen}
              options={people}
              onChange={setChosen}
              {...(chosen === personId ? { hint: t("team.selfHint") } : {})}
            />
          ) : null}
          {center?.managerName ? (
            <OptionSelect
              label={t("team.previous")}
              value={previous}
              options={[
                { id: "staff", label: t("team.previousStaff") },
                { id: "remove", label: t("team.previousRemove") },
              ]}
              onChange={setPrevious}
            />
          ) : null}
          {asks ? (
            <Field>
              <FieldLabel htmlFor="assign-note">{t("team.note")}</FieldLabel>
              <Textarea
                id="assign-note"
                maxLength={300}
                value={note}
                aria-describedby="assign-note-text"
                onChange={(event) => {
                  setNote(event.target.value)
                }}
              />
              <FieldDescription id="assign-note-text">
                {t("team.noteHint")}
              </FieldDescription>
            </Field>
          ) : null}
          {assign.isError ? (
            <FieldError>{refusal(assign.error)}</FieldError>
          ) : null}
        </FieldGroup>
      )}
      <DialogFooter closeLabel={t("team.cancel")}>
        <Button
          isPending={assign.isPending}
          isDisabled={center === undefined}
          onPress={() => {
            assign.mutate(
              {
                organizationId,
                centerId,
                personId: target,
                previous,
                note: note.trim(),
              },
              {
                onSuccess: (result) => {
                  setNote("")
                  onOpenChange(false)
                  if (result.outcome === "requested") onRequested()
                },
              }
            )
          }}
        >
          {asks ? t("team.requestSend") : t("team.assign")}
        </Button>
      </DialogFooter>
    </Dialog>
  )
}

/** Requests to manage a center: the owner decides, a manager follows theirs. */
export function RequestList({
  requests,
  centers,
  isOwner,
}: {
  requests: readonly AssignmentRequest[]
  centers: readonly CenterRow[]
  isOwner: boolean
}) {
  const { t } = useTranslation("organization")
  const refusal = useRefusal()
  const date = useDate()
  const decide = useDecideRequest()
  const status: Record<AssignmentRequest["status"], string> = {
    pending: t("team.request.pending"),
    approved: t("team.request.approved"),
    declined: t("team.request.declined"),
  }
  if (requests.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">{t("team.noRequests")}</p>
    )
  }
  return (
    <ul className="flex flex-col divide-y">
      {requests.map((r) => (
        <li
          key={r.id}
          className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-col gap-1 text-sm">
            <span className="font-medium">
              {t("team.requestLine", {
                name: r.personName,
                center: centers.find((c) => c.id === r.centerId)?.name ?? "",
              })}
            </span>
            <span className="text-muted-foreground tabular-nums">
              {date(r.requestedAt)}
              {r.note ? ` · ${r.note}` : ""}
            </span>
          </div>
          {isOwner && r.status === "pending" ? (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                isDisabled={decide.isPending}
                onPress={() => {
                  decide.mutate({ id: r.id, decision: "declined" })
                }}
              >
                {t("team.decline")}
              </Button>
              <Button
                size="sm"
                isDisabled={decide.isPending}
                onPress={() => {
                  decide.mutate({ id: r.id, decision: "approved" })
                }}
              >
                {t("team.approve")}
              </Button>
            </div>
          ) : (
            <Badge variant={r.status === "pending" ? "secondary" : "outline"}>
              {status[r.status]}
            </Badge>
          )}
        </li>
      ))}
      {decide.isError ? (
        <li className="py-3">
          <FieldError>{refusal(decide.error)}</FieldError>
        </li>
      ) : null}
    </ul>
  )
}
