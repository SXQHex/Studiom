import { useMutation, useQuery } from "@tanstack/react-query"
import { getRouteApi, Navigate, useRouter } from "@tanstack/react-router"
import {
  invitationAccept,
  invitationJoin,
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
import { rememberBinding } from "@/features/bindings/api/last-binding"
import { currentSessionQuery } from "@/features/bindings/api/queries"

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

interface OpenInvitation {
  organizationName: string
  role: InvitationRole
  email: string
  firstName: string
  lastName: string
}

function InviteHeading({ invitation }: { invitation: OpenInvitation }) {
  const { t } = useTranslation("public-auth")
  const role = useRoleName(invitation.role)
  return (
    <AuthHeading
      title={t("invite.title")}
      hint={t("invite.hint", {
        organization: invitation.organizationName,
        role,
      })}
    />
  )
}

/** The address the invitation went to; it cannot be changed here. */
function InvitedEmail({ email, hint }: { email: string; hint: string }) {
  const { t } = useTranslation("public-auth")
  return (
    <Field>
      <FieldLabel htmlFor="email">{t("fields.email")}</FieldLabel>
      <Input
        id="email"
        name="email"
        type="email"
        autoComplete="username"
        defaultValue={email}
        readOnly
      />
      <FieldDescription>{hint}</FieldDescription>
    </Field>
  )
}

/**
 * An invitation to an address that already has an account. One person is one account
 * (ADR-001): the account signs in, then joins with one press and keeps its other
 * organizations.
 */
function AccountInvite({
  token,
  invitation,
}: {
  token: string
  invitation: OpenInvitation
}) {
  const { t } = useTranslation(["public-auth", "common"])
  const router = useRouter()
  const session = useQuery(currentSessionQuery)
  const signedIn = useSignedIn()
  const join = useMutation({
    mutationFn: () => callOperation(invitationJoin, { token }),
    onSuccess: async (next) => {
      const before = new Set(session.data?.bindings.map((b) => b.id))
      // Opens the organization that was just joined.
      const joined = next.bindings.find((b) => !before.has(b.id))
      if (joined) rememberBinding(joined)
      await signedIn(next)
    },
  })

  if (session.isPending) {
    return <LoadingState label={t("common:loading.label")} />
  }
  if (session.isError) {
    return <LoadError retry={() => void session.refetch()} />
  }

  const signIn = router.buildLocation({
    to: "/auth/login",
    search: { invite: token },
  }).href
  const person = session.data?.person
  const same =
    person !== undefined &&
    person.email.toLowerCase() === invitation.email.toLowerCase()

  if (!same) {
    return (
      <FieldGroup>
        <InviteHeading invitation={invitation} />
        <InvitedEmail
          email={invitation.email}
          hint={
            person === undefined
              ? t("invite.accountHint")
              : t("invite.otherAccount", { email: person.email })
          }
        />
        <Field>
          <LinkButton href={signIn}>
            {person === undefined ? t("login.submit") : t("invite.otherSignIn")}
          </LinkButton>
        </Field>
      </FieldGroup>
    )
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        join.mutate()
      }}
    >
      <FieldGroup>
        <InviteHeading invitation={invitation} />
        <InvitedEmail email={invitation.email} hint={t("invite.joinHint")} />
        {join.isError ? <FieldError>{t("failed")}</FieldError> : null}
        <Field>
          <Button type="submit" isDisabled={join.isPending}>
            {t("invite.submit")}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  )
}

/** An invitation to a new address: accepting it opens the account. */
function InviteForm({
  token,
  invitation,
}: {
  token: string
  invitation: OpenInvitation
}) {
  const { t } = useTranslation("public-auth")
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
        <InviteHeading invitation={invitation} />
        <InvitedEmail email={invitation.email} hint={t("invite.emailHint")} />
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
      ) : invitation.data?.account === "existing" ? (
        <AccountInvite token={token} invitation={invitation.data} />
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
