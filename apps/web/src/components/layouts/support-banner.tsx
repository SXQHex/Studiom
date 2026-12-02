import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import type { SupportSession } from "@workspace/contracts/platform"
import { useEffect, useState } from "react"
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
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"

import { useAppForm } from "@/components/forms/app-form"
import { usePlatformRole } from "@/features/bindings/api/platform-role"
import {
  supportCurrentQuery,
  useElevateSupport,
  useEndSupport,
} from "@/features/support/api/queries"
import { useTicker } from "@/lib/use-now"

const barButton =
  "border-primary-foreground/45 bg-transparent text-primary-foreground hover:bg-primary-foreground/15"

/**
 * The bar over a tenant's Yönetim shell while the platform team is in it as
 * support (ADR-001): whose shell, read or write, the time left and the way out.
 * Only a platform person asks for it.
 */
export function SupportBanner({ enabled }: { enabled: boolean }) {
  const current = useQuery(Object.assign({}, supportCurrentQuery, { enabled }))
  return current.data ? <SupportBar session={current.data} /> : null
}

function SupportBar({ session }: { session: SupportSession }) {
  const { t } = useTranslation("platform")
  const navigate = useNavigate()
  const role = usePlatformRole()
  const end = useEndSupport()
  const now = useTicker(1000)
  const left = Math.max(0, Date.parse(session.expiresAt) - now)
  const minutes = Math.floor(left / 60_000)
  const seconds = Math.floor((left % 60_000) / 1000)
  const clock = `${minutes}:${String(seconds).padStart(2, "0")}`
  const over = left === 0

  const exit = () => {
    end.mutate(session.id, {
      onSuccess: () =>
        void navigate({ to: "/platform/support/supportSessions" }),
    })
  }
  // The session closes by itself when its time is up.
  useEffect(() => {
    if (over && end.isIdle) exit()
  })

  return (
    <section
      aria-label={t("support.banner.label")}
      className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 bg-primary px-4 py-2 text-sm text-primary-foreground"
    >
      <span>
        <strong className="font-medium">
          {t("support.banner.title", { name: session.organizationName })}
        </strong>
        {" · "}
        {session.access === "read"
          ? t("support.banner.read")
          : t("support.banner.write")}
      </span>
      <span>
        {t("support.banner.left")}{" "}
        <time
          role="timer"
          dateTime={`PT${minutes}M${seconds}S`}
          className="tabular-nums"
        >
          {clock}
        </time>
      </span>
      {role === "platform_owner" && session.access === "read" ? (
        <ElevateSupport session={session} />
      ) : null}
      <Button
        size="sm"
        variant="outline"
        className={barButton}
        isDisabled={end.isPending}
        onPress={exit}
      >
        {t("support.banner.exit")}
      </Button>
    </section>
  )
}

function ElevateSupport({ session }: { session: SupportSession }) {
  const { t } = useTranslation(["platform", "shell"])
  const [open, setOpen] = useState(false)
  const elevate = useElevateSupport()
  const form = useAppForm({
    defaultValues: { reason: "" },
    onSubmit: ({ value, formApi }) => {
      elevate.mutate(
        { sessionId: session.id, reason: value.reason.trim() },
        {
          onSuccess: () => {
            setOpen(false)
            formApi.reset()
          },
        }
      )
    },
  })

  return (
    <DialogTrigger isOpen={open} onOpenChange={setOpen}>
      <Button size="sm" variant="outline" className={barButton}>
        {t("support.elevate.open")}
      </Button>
      <Dialog closeLabel={t("shell:close")} className="sm:max-w-md">
        <form.AppForm>
          <form.Form className="gap-6">
            <DialogHeader>
              <DialogTitle>{t("support.elevate.title")}</DialogTitle>
              <DialogDescription>
                {t("support.elevate.text", { name: session.organizationName })}
              </DialogDescription>
            </DialogHeader>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="elevate-reason">
                  {t("support.elevate.reason")}
                </FieldLabel>
                <form.AppField name="reason">
                  {(field) => (
                    <field.TextInput
                      id="elevate-reason"
                      required
                      autoComplete="off"
                    />
                  )}
                </form.AppField>
              </Field>
              {elevate.isError ? (
                <FieldError>{t("support.failed")}</FieldError>
              ) : null}
            </FieldGroup>
            <DialogFooter closeLabel={t("support.cancel")}>
              <Button type="submit" isDisabled={elevate.isPending}>
                {t("support.elevate.submit")}
              </Button>
            </DialogFooter>
          </form.Form>
        </form.AppForm>
      </Dialog>
    </DialogTrigger>
  )
}
