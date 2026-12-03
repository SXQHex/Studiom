import { useMutation } from "@tanstack/react-query"
import type { Person } from "@workspace/contracts/person"
import { MailIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"

import { resendInviteMutation } from "../api/queries"

/** Sends the pending invitation again; shows that it went. */
export function ResendInvite({
  person,
  organizationId,
  size = "sm",
}: {
  person: Person
  organizationId: string
  size?: "sm" | "default"
}) {
  const { t } = useTranslation("center")
  const resend = useMutation(resendInviteMutation)
  if (person.accountStatus !== "invited") return null
  const name = `${person.firstName} ${person.lastName}`
  return (
    <Button
      variant="outline"
      size={size}
      isDisabled={resend.isPending || resend.isSuccess}
      aria-label={
        resend.isSuccess
          ? t("members.resent")
          : t("members.resendFor", { name })
      }
      onPress={() => {
        resend.mutate({ organizationId, personId: person.id })
      }}
    >
      <MailIcon data-icon="inline-start" />
      {resend.isSuccess ? t("members.resent") : t("members.resend")}
    </Button>
  )
}
