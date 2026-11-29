import { useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import type { CurrentSession } from "@workspace/contracts/person"
import { useTranslation } from "react-i18next"

import { currentSessionQuery } from "@/features/bindings/api/queries"

import { SecondFactor } from "@/features/auth/components/second-factor"

/** The Platform shell asks for the second factor again (ADR-001). */
export function StepUpPage() {
  const { t } = useTranslation("public-auth")
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return (
    <SecondFactor
      challenge={undefined}
      title={t("code.stepUpTitle")}
      hint={t("code.stepUpHint")}
      onVerified={async (session: CurrentSession) => {
        queryClient.setQueryData(currentSessionQuery.queryKey, session)
        await navigate({ to: "/platform" })
      }}
    />
  )
}
