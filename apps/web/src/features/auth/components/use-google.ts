import { useMutation } from "@tanstack/react-query"
import { googleSignIn } from "@workspace/contracts/auth"
import { locale } from "@workspace/contracts/primitives"
import { useTranslation } from "react-i18next"

import { callOperation } from "@/lib/api/client"

import { useSignedIn } from "./use-signed-in"

/** What the Google button does. In mock mode it stands for one sample account. */
export function useGoogle(intent: "sign_in" | "sign_up", invite = "") {
  const { i18n } = useTranslation("public-auth")
  const signedIn = useSignedIn(invite)
  return useMutation({
    mutationFn: () =>
      callOperation(googleSignIn, {
        intent,
        locale: locale.catch("tr").parse(i18n.resolvedLanguage),
      }),
    onSuccess: (session) => signedIn(session),
  })
}
