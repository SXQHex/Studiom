import { useMutation } from "@tanstack/react-query"
import { getRouteApi } from "@tanstack/react-router"
import { verifyEmail } from "@workspace/contracts/auth"
import { useTranslation } from "react-i18next"

import { Button, LinkButton } from "@workspace/ui/components/button"
import { StateView } from "@workspace/ui/components/state-view"

import { callOperation } from "@/api/client"

import { AuthHeading, AuthLayout } from "./auth-layout"
import { useSignedIn } from "./use-signed-in"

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
    onSuccess: signedIn,
  })

  return (
    <AuthLayout>
      {token === "" || verify.isError ? (
        <StateView
          kind="error"
          headingLevel={1}
          title={t("verify.invalidTitle")}
          description={t("verify.invalidText")}
        >
          <LinkButton href="/auth/signup">{t("verify.again")}</LinkButton>
        </StateView>
      ) : (
        <div className="flex flex-col gap-6">
          <AuthHeading title={t("verify.title")} hint={t("verify.text")} />
          <Button
            isDisabled={verify.isPending}
            onPress={() => {
              verify.mutate()
            }}
          >
            {t("verify.submit")}
          </Button>
        </div>
      )}
    </AuthLayout>
  )
}
