import { getRouteApi } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { SecondFactor } from "./second-factor"
import { useSignedIn } from "./use-signed-in"

const route = getRouteApi("/auth/mfa")

/** The second step of a password sign-in. */
export function MfaPage() {
  const { t } = useTranslation("public-auth")
  const { challenge } = route.useSearch()
  const signedIn = useSignedIn()

  return (
    <SecondFactor
      challenge={challenge}
      title={t("code.mfaTitle")}
      hint={t("code.mfaHint")}
      onVerified={signedIn}
    />
  )
}
