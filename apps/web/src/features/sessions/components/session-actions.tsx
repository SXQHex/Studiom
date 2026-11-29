import { useMutation } from "@tanstack/react-query"
import type { EditScope, Session } from "@workspace/contracts/schedule"
import { BanIcon, PencilIcon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Textarea } from "@workspace/ui/components/textarea"

import { useRefusalText } from "@/lib/refusal"

import { cancelSessionsMutation } from "../api/queries"
import { EditSessionDialog, ScopeChoice } from "./session-form"

interface Center {
  id: string
  organizationId: string
  timeZone: string
}

/** Cancelling always takes a reason; members see it and get their credit back. */
export function CancelSession({ session }: { session: Session }) {
  const { t } = useTranslation(["center", "shell"])
  const refusal = useRefusalText()
  const [open, setOpen] = useState(false)
  const [scope, setScope] = useState<EditScope>("this")
  const cancel = useMutation(cancelSessionsMutation)

  return (
    <DialogTrigger isOpen={open} onOpenChange={setOpen}>
      <Button variant="destructive">
        <BanIcon data-icon="inline-start" />
        {t("detail.cancel")}
      </Button>
      <Dialog closeLabel={t("shell:close")} className="sm:max-w-md">
        <form
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            const reason = new FormData(event.currentTarget).get("reason")
            if (typeof reason !== "string" || reason.trim() === "") return
            cancel.mutate(
              { sessionId: session.id, scope, reason: reason.trim() },
              {
                onSuccess: () => {
                  setOpen(false)
                },
              }
            )
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("detail.cancelTitle")}</DialogTitle>
            <DialogDescription>{t("detail.cancelText")}</DialogDescription>
          </DialogHeader>
          <FieldGroup>
            {session.seriesId === null ? null : (
              <ScopeChoice
                idPrefix="cancel"
                value={scope}
                onChange={setScope}
              />
            )}
            <Field>
              <FieldLabel htmlFor="cancel-reason">
                {t("detail.cancelReason")}
              </FieldLabel>
              <Textarea
                id="cancel-reason"
                name="reason"
                required
                rows={3}
                aria-describedby="cancel-reason-hint"
              />
              <FieldDescription id="cancel-reason-hint">
                {t("detail.cancelReasonHint")}
              </FieldDescription>
            </Field>
            {cancel.isError ? (
              <FieldError>{refusal(cancel.error)}</FieldError>
            ) : null}
          </FieldGroup>
          <DialogFooter closeLabel={t("form.cancel")}>
            <Button
              type="submit"
              variant="destructive"
              isDisabled={cancel.isPending}
            >
              {t("detail.cancelConfirm")}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </DialogTrigger>
  )
}

/** Opens the edit form; the dialog mounts fresh so it reads the latest values. */
export function EditSession({
  session,
  center,
}: {
  session: Session
  center: Center
}) {
  const { t } = useTranslation("center")
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button
        variant="outline"
        onPress={() => {
          setOpen(true)
        }}
      >
        <PencilIcon data-icon="inline-start" />
        {t("detail.edit")}
      </Button>
      {open ? (
        <EditSessionDialog
          session={session}
          center={center}
          isOpen
          onOpenChange={setOpen}
        />
      ) : null}
    </>
  )
}
