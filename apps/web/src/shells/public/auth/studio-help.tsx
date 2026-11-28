import { useMutation } from "@tanstack/react-query"
import { notifyStudio } from "@workspace/contracts/auth"
import { useTranslation } from "react-i18next"

import { Button, LinkButton } from "@workspace/ui/components/button"
import { Field, FieldError } from "@workspace/ui/components/field"

import { callOperation } from "@/api/client"

import { AuthLayout } from "./auth-layout"
import { AuthMessage } from "./auth-message"

/** A way in is closed and only the studio can open it again. */
export function StudioHelp({ title, hint }: { title: string; hint: string }) {
  const { t } = useTranslation("public-auth")
  const notify = useMutation({
    mutationFn: () => callOperation(notifyStudio, {}),
  })

  return (
    <AuthLayout>
      <AuthMessage title={title} hint={hint}>
        <Field>
          <Button
            isDisabled={notify.isPending || notify.isSuccess}
            onPress={() => {
              notify.mutate()
            }}
          >
            {t("notify.send")}
          </Button>
          {notify.isSuccess ? (
            <output className="text-center text-sm text-muted-foreground">
              {t("notify.sent")}
            </output>
          ) : null}
        </Field>
        {notify.isError ? <FieldError>{t("failed")}</FieldError> : null}
        <Field>
          <LinkButton href="/auth/login" variant="outline">
            {t("back")}
          </LinkButton>
        </Field>
      </AuthMessage>
    </AuthLayout>
  )
}
