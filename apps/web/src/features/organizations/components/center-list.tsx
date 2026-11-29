import type { CenterRow } from "@workspace/contracts/organization-admin"
import type { Currency } from "@workspace/contracts/primitives"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { Button, LinkButton } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import {
  Field,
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

import { ApiRequestError } from "@/lib/api/client"

import { useCreateCenter, useSetCenterStatus } from "../api/admin"
import { OptionSelect } from "./fields"
import { useRefusal } from "./labels"

/** Time zones a new center is offered; IANA names, never offsets (ADR-008). */
const timeZones = [
  "Europe/Istanbul",
  "Europe/Berlin",
  "Europe/Amsterdam",
  "Europe/London",
] as const

/** The organization's centers, archived ones included; choosing one opens it. */
export function CenterTable({
  centers,
  label,
  onOpen,
}: {
  centers: readonly CenterRow[]
  label: string
  onOpen: (id: string) => void
}) {
  const { t } = useTranslation("organization")
  return (
    <Table
      aria-label={label}
      className="min-w-[44rem]"
      onRowAction={(key) => {
        onOpen(String(key))
      }}
    >
      <TableHeader>
        <TableHead isRowHeader>{t("centers.columns.name")}</TableHead>
        <TableHead>{t("centers.columns.manager")}</TableHead>
        <TableHead className="text-end">
          {t("centers.columns.members")}
        </TableHead>
        <TableHead className="text-end">{t("centers.columns.rooms")}</TableHead>
        <TableHead>{t("centers.columns.status")}</TableHead>
      </TableHeader>
      <TableBody
        items={centers}
        renderEmptyState={() => (
          <StateView kind="empty" title={t("centers.empty")} />
        )}
      >
        {(c) => (
          <TableRow id={c.id}>
            <TableCell>
              <div className="flex flex-col">
                <span className="font-medium">{c.name}</span>
                <span className="text-muted-foreground">
                  {c.city} · {c.timeZone}
                </span>
              </div>
            </TableCell>
            <TableCell>
              {c.managerName ?? (
                <span className="text-muted-foreground">
                  {t("centers.noManager")}
                </span>
              )}
            </TableCell>
            <TableCell className="text-end tabular-nums">
              {c.activeMembers}
            </TableCell>
            <TableCell className="text-end tabular-nums">{c.rooms}</TableCell>
            <TableCell>
              <Badge variant={c.status === "active" ? "secondary" : "outline"}>
                {c.status === "active"
                  ? t("centers.active")
                  : t("centers.archived")}
              </Badge>
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}

/** One center: what archiving keeps, and the way to its team. */
export function CenterSheet({
  center,
  onClose,
  onLimit,
}: {
  center: CenterRow | undefined
  onClose: () => void
  onLimit: () => void
}) {
  const { t } = useTranslation(["organization", "shell"])
  const refusal = useRefusal()
  const status = useSetCenterStatus()
  const archived = center?.status === "archived"
  return (
    <Sheet
      isOpen={center !== undefined}
      onOpenChange={(open) => {
        if (!open) {
          status.reset()
          onClose()
        }
      }}
      closeLabel={t("shell:close")}
      className="sm:max-w-md"
    >
      {center ? (
        <>
          <SheetHeader>
            <SheetTitle>{center.name}</SheetTitle>
            <SheetDescription>
              {center.city} · {center.timeZone} · {center.currency}
            </SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-4 px-4 text-sm">
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
              <dt className="text-muted-foreground">
                {t("centers.columns.manager")}
              </dt>
              <dd>{center.managerName ?? t("centers.noManager")}</dd>
              <dt className="text-muted-foreground">
                {t("centers.columns.members")}
              </dt>
              <dd className="tabular-nums">{center.activeMembers}</dd>
              <dt className="text-muted-foreground">
                {t("centers.columns.rooms")}
              </dt>
              <dd className="tabular-nums">{center.rooms}</dd>
            </dl>
            <p className="text-muted-foreground">
              {archived ? t("centers.restoreText") : t("centers.archiveText")}
            </p>
            {status.isError ? (
              <FieldError>{refusal(status.error)}</FieldError>
            ) : null}
          </div>
          <SheetFooter className="flex-row flex-wrap gap-2">
            <LinkButton
              variant="outline"
              href="/management/organization/organizations/team"
            >
              {t("centers.toTeam")}
            </LinkButton>
            <Button
              variant={archived ? "default" : "destructive"}
              isPending={status.isPending}
              onPress={() => {
                status.mutate(
                  { id: center.id, status: archived ? "active" : "archived" },
                  {
                    onError: (error) => {
                      if (
                        error instanceof ApiRequestError &&
                        error.reason === "plan_limit"
                      )
                        onLimit()
                    },
                  }
                )
              }}
            >
              {archived ? t("centers.restore") : t("centers.archive")}
            </Button>
          </SheetFooter>
        </>
      ) : null}
    </Sheet>
  )
}

/** Opens a center within the plan's quota; the limit dialog answers beyond it. */
export function NewCenter({
  organizationId,
  isOpen,
  onOpenChange,
  onLimit,
}: {
  organizationId: string
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onLimit: () => void
}) {
  const { t } = useTranslation(["organization", "shell"])
  const refusal = useRefusal()
  const create = useCreateCenter()
  const [name, setName] = useState("")
  const [city, setCity] = useState("")
  const [timeZone, setTimeZone] =
    useState<(typeof timeZones)[number]>("Europe/Istanbul")
  const [currency, setCurrency] = useState<Currency>("TRY")
  const valid = name.trim().length >= 2 && city.trim().length >= 2

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) create.reset()
        onOpenChange(open)
      }}
      closeLabel={t("shell:close")}
      className="sm:max-w-md"
    >
      <DialogHeader>
        <DialogTitle>{t("centers.add")}</DialogTitle>
        <DialogDescription>{t("centers.addText")}</DialogDescription>
      </DialogHeader>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="center-name">
            {t("centers.columns.name")}
          </FieldLabel>
          <Input
            id="center-name"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
            }}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="center-city">{t("centers.city")}</FieldLabel>
          <Input
            id="center-city"
            value={city}
            onChange={(event) => {
              setCity(event.target.value)
            }}
          />
        </Field>
        <OptionSelect
          label={t("centers.timeZone")}
          hint={t("centers.timeZoneHint")}
          value={timeZone}
          options={timeZones.map((z) => ({ id: z, label: z }))}
          onChange={(zone) => {
            setTimeZone(zone)
            setCurrency(zone === "Europe/Istanbul" ? "TRY" : "EUR")
          }}
        />
        <OptionSelect
          label={t("centers.currency")}
          value={currency}
          options={[
            { id: "TRY", label: "TRY" },
            { id: "EUR", label: "EUR" },
          ]}
          onChange={setCurrency}
        />
        {create.isError ? (
          <FieldError>{refusal(create.error)}</FieldError>
        ) : null}
      </FieldGroup>
      <DialogFooter closeLabel={t("centers.cancel")}>
        <Button
          isPending={create.isPending}
          isDisabled={!valid}
          onPress={() => {
            create.mutate(
              {
                organizationId,
                name: name.trim(),
                city: city.trim(),
                timeZone,
                currency,
              },
              {
                onSuccess: () => {
                  setName("")
                  setCity("")
                  onOpenChange(false)
                },
                onError: (error) => {
                  if (
                    error instanceof ApiRequestError &&
                    error.reason === "plan_limit"
                  ) {
                    onOpenChange(false)
                    onLimit()
                  }
                },
              }
            )
          }}
        >
          {t("centers.create")}
        </Button>
      </DialogFooter>
    </Dialog>
  )
}
