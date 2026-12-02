import { useTranslation } from "react-i18next"

import { Status } from "@workspace/ui/components/status"
import { Button, LinkButton } from "@workspace/ui/components/button"
import { Field } from "@workspace/ui/components/field"

import { AuthMessage } from "./auth-message"

/** "A mail is on its way": the step after sign-up and after asking for a new password. */
export function SentStep({
  hint,
  previewHref,
  resend,
}: {
  hint: string
  /** Mock mode only; a real backend sends the link by mail. */
  previewHref: string | null
  resend?: { send: () => void; isPending: boolean; isDone: boolean }
}) {
  const { t } = useTranslation("public-auth")

  return (
    <AuthMessage title={t("sent.title")} hint={hint}>
      {previewHref === null ? null : (
        <Field>
          <LinkButton href={previewHref}>{t("sent.preview")}</LinkButton>
        </Field>
      )}
      {resend ? (
        <Field>
          <Button
            variant="outline"
            isDisabled={resend.isPending}
            onPress={resend.send}
          >
            {t("sent.resend")}
          </Button>
          {resend.isDone ? (
            <Status className="text-center text-sm text-muted-foreground">
              {t("sent.resent")}
            </Status>
          ) : null}
        </Field>
      ) : null}
      <Field>
        <LinkButton href="/auth/login" variant="outline">
          {t("back")}
        </LinkButton>
      </Field>
    </AuthMessage>
  )
}
