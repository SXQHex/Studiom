import { useMutation } from "@tanstack/react-query"
import { notifyOrganization } from "@workspace/contracts/auth"
import { useTranslation } from "react-i18next"

import { Status } from "@workspace/ui/components/status"
import { Button, LinkButton } from "@workspace/ui/components/button"
import { Field, FieldError } from "@workspace/ui/components/field"

import { callOperation } from "@/lib/api/client"

import { AuthLayout } from "./auth-layout"
import { AuthMessage } from "./auth-message"

/** A way in is closed and only the organization can open it again. */
export function OrganizationHelp({
  title,
  hint,
}: {
  title: string
  hint: string
}) {
  const { t } = useTranslation("public-auth")
  const notify = useMutation({
    mutationFn: () => callOperation(notifyOrganization, {}),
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
            <Status className="text-center text-sm text-muted-foreground">
              {t("notify.sent")}
            </Status>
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
