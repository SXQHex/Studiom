import { useMutation, useQuery } from "@tanstack/react-query"
import { getRouteApi, Navigate } from "@tanstack/react-router"
import {
  invitationAccept,
  passwordRules,
  type InvitationRole,
} from "@workspace/contracts/auth"
import type { z } from "zod"
import { useTranslation } from "react-i18next"

import { Button, LinkButton } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { LoadingState } from "@workspace/ui/components/loading-state"
import { StateView } from "@workspace/ui/components/state-view"

import { ApiRequestError, callOperation } from "@/lib/api/client"

import { AuthHeading, AuthLayout } from "@/features/auth/components/auth-layout"
import { BackToLogin } from "@/features/auth/components/back-to-login"
import { textOf } from "@/features/auth/components/form-data"
import { splitFullName } from "@/features/auth/components/full-name"
import { LoadError } from "@/features/auth/components/load-error"
import { invitationQuery } from "@/features/auth/api/queries"
import { useSignedIn } from "@/features/auth/components/use-signed-in"

const route = getRouteApi("/auth/invite")

function useRoleName(role: InvitationRole) {
  const { t } = useTranslation("public-auth")
  const names = {
    owner: t("invite.roles.owner"),
    org_manager: t("invite.roles.orgManager"),
    center_manager: t("invite.roles.centerManager"),
    staff: t("invite.roles.staff"),
    instructor: t("invite.roles.instructor"),
    assistant: t("invite.roles.assistant"),
    member: t("invite.roles.member"),
  } satisfies Record<InvitationRole, string>
  return names[role]
}

function InviteForm({
  token,
  invitation,
}: {
  token: string
  invitation: {
    organizationName: string
    role: InvitationRole
    email: string
    firstName: string
    lastName: string
  }
}) {
  const { t } = useTranslation("public-auth")
  const role = useRoleName(invitation.role)
  const signedIn = useSignedIn()
  const accept = useMutation({
    mutationFn: (input: z.input<typeof invitationAccept.request>) =>
      callOperation(invitationAccept, input),
    onSuccess: signedIn,
  })

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const name = splitFullName(textOf(data, "fullName"))
        if (!name) return
        accept.mutate({
          ...name,
          token,
          password: textOf(data, "password"),
          // The required checkbox keeps the form from being sent without it.
          acceptTerms: true,
        })
      }}
    >
      <FieldGroup>
        <AuthHeading
          title={t("invite.title")}
          hint={t("invite.hint", {
            organization: invitation.organizationName,
            role,
          })}
        />
        <Field>
          <FieldLabel htmlFor="email">{t("fields.email")}</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            defaultValue={invitation.email}
            readOnly
          />
          <FieldDescription>{t("invite.emailHint")}</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="name">{t("fields.fullName")}</FieldLabel>
          <Input
            id="name"
            name="fullName"
            type="text"
            autoComplete="name"
            defaultValue={`${invitation.firstName} ${invitation.lastName}`}
            required
            pattern="\s*\S+(\s+\S+)+\s*"
            title={t("errors.fullName")}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="password">{t("fields.password")}</FieldLabel>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={passwordRules.minLength}
            pattern={passwordRules.pattern}
            title={t("fields.passwordHint")}
            required
          />
          <FieldDescription>{t("fields.passwordHint")}</FieldDescription>
        </Field>
        <Field orientation="horizontal">
          <Checkbox id="terms" name="terms" isRequired />
          <FieldLabel htmlFor="terms">{t("invite.terms")}</FieldLabel>
        </Field>
        {accept.isError ? <FieldError>{t("failed")}</FieldError> : null}
        <Field>
          <Button type="submit" isDisabled={accept.isPending}>
            {t("invite.submit")}
          </Button>
          <BackToLogin />
        </Field>
      </FieldGroup>
    </form>
  )
}

/** Where the invitation link lands: the only way into an organization (ADR-004). */
export function InvitePage() {
  const { t } = useTranslation(["public-auth", "common"])
  const { token } = route.useSearch()
  const invitation = useQuery({
    ...invitationQuery(token),
    enabled: token !== "",
  })
  const unknown =
    token === "" ||
    (invitation.error instanceof ApiRequestError &&
      invitation.error.code === "not_found")

  if (invitation.data?.status === "expired") {
    return <Navigate to="/auth/invite-expired" replace />
  }

  return (
    <AuthLayout>
      {unknown ? (
        <StateView
          kind="error"
          headingLevel={1}
          title={t("link.invalidTitle")}
          description={t("link.invalidText")}
        >
          <LinkButton href="/auth/login">{t("back")}</LinkButton>
        </StateView>
      ) : invitation.data ? (
        <InviteForm token={token} invitation={invitation.data} />
      ) : invitation.isError ? (
        <LoadError retry={() => void invitation.refetch()} />
      ) : (
        <LoadingState label={t("common:loading.label")} />
      )}
    </AuthLayout>
  )
}
