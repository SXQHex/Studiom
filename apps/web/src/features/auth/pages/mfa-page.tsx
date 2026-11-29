import { getRouteApi } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { SecondFactor } from "@/features/auth/components/second-factor"
import { useSignedIn } from "@/features/auth/components/use-signed-in"

const route = getRouteApi("/auth/mfa")

/** The second step of a password sign-in. */
export function MfaPage() {
  const { t } = useTranslation("public-auth")
  const { challenge, invite } = route.useSearch()
  const signedIn = useSignedIn(invite)

  return (
    <SecondFactor
      challenge={challenge}
      title={t("code.mfaTitle")}
      hint={t("code.mfaHint")}
      onVerified={signedIn}
    />
  )
}
