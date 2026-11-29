import { useMutation } from "@tanstack/react-query"
import { getRouteApi } from "@tanstack/react-router"
import { verifyEmail } from "@workspace/contracts/auth"
import { useTranslation } from "react-i18next"

import { Button, LinkButton } from "@workspace/ui/components/button"
import { Field } from "@workspace/ui/components/field"
import { StateView } from "@workspace/ui/components/state-view"

import { callOperation } from "@/lib/api/client"

import { AuthLayout } from "@/features/auth/components/auth-layout"
import { AuthMessage } from "@/features/auth/components/auth-message"
import { BackToLogin } from "@/features/auth/components/back-to-login"
import { takeInvite } from "@/features/auth/components/pending-invite"
import { useSignedIn } from "@/features/auth/components/use-signed-in"

const route = getRouteApi("/auth/verify")

/**
 * Where the link in the verification mail lands. A press verifies, so a mail scanner
 * that only opens the link does not use it up.
 */
export function VerifyPage() {
  const { t } = useTranslation("public-auth")
  const { token } = route.useSearch()
  const signedIn = useSignedIn()
  const verify = useMutation({
    mutationFn: () => callOperation(verifyEmail, { token }),
    // Back to the invitation this account was opened for, when it was started in this tab.
    onSuccess: (session) => signedIn(session, takeInvite()),
  })

  return (
    <AuthLayout>
      {token === "" || verify.isError ? (
        <StateView
          kind="error"
          headingLevel={1}
          title={t("link.invalidTitle")}
          description={t("link.invalidText")}
        >
          <LinkButton href="/auth/signup">{t("verify.again")}</LinkButton>
        </StateView>
      ) : (
        <AuthMessage title={t("verify.title")} hint={t("verify.text")}>
          <Field>
            <Button
              isDisabled={verify.isPending}
              onPress={() => {
                verify.mutate()
              }}
            >
              {t("verify.submit")}
            </Button>
            <BackToLogin />
          </Field>
        </AuthMessage>
      )}
    </AuthLayout>
  )
}
