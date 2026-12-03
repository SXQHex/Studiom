import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import { getRouteApi, useNavigate } from "@tanstack/react-router"
import { invitationAccept, signOut } from "@workspace/contracts/auth"
import type { Binding, CurrentSession } from "@workspace/contracts/person"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button, LinkButton } from "@workspace/ui/components/button"
import { Field, FieldGroup, FieldLabel } from "@workspace/ui/components/field"
import { Form } from "@workspace/ui/components/form"
import { Input } from "@workspace/ui/components/input"
import { LoadingState } from "@workspace/ui/components/loading-state"
import { StateView } from "@workspace/ui/components/state-view"
import { Link } from "@workspace/ui/components/link"

import { callOperation } from "@/lib/api/client"

import { shellOf } from "@/components/layouts/navigation"
import { AuthHeading, AuthLayout } from "@/features/auth/components/auth-layout"
import { AuthMessage } from "@/features/auth/components/auth-message"
import { LoadError } from "@/features/auth/components/load-error"
import { rememberBinding } from "@/features/bindings/api/last-binding"
import { currentSessionQuery } from "@/features/bindings/api/queries"

const route = getRouteApi("/auth/invite")

interface Accepted {
  organizationName: string
  binding: Binding
}

const loginOf = (token: string) =>
  `/auth/login?invite=${encodeURIComponent(token)}`
const signupOf = (token: string) =>
  `/auth/signup?invite=${encodeURIComponent(token)}`

/** Nobody is signed in: the invitation needs an account, new or existing. */
function SignedOut({ token }: { token: string }) {
  const { t } = useTranslation("public-auth")
  return (
    <AuthMessage title={t("invite.title")} hint={t("invite.signedOutHint")}>
      <Field>
        <LinkButton href={loginOf(token)}>{t("login.submit")}</LinkButton>
        <LinkButton href={signupOf(token)} variant="outline">
          {t("signup.submit")}
        </LinkButton>
      </Field>
    </AuthMessage>
  )
}

/**
 * Someone is signed in. Nothing here tells whether this is the account the invitation
 * went to: that is only found out when it is accepted (ADR-028).
 */
function SignedIn({
  token,
  session,
  queryClient,
  onAccepted,
}: {
  token: string
  session: CurrentSession
  queryClient: QueryClient
  onAccepted: (accepted: Accepted) => void
}) {
  const { t } = useTranslation("public-auth")
  const navigate = useNavigate()
  const accept = useMutation({
    mutationFn: () => callOperation(invitationAccept, { token }),
    onSuccess: ({ session: next, organizationName, bindingId }) => {
      queryClient.setQueryData(currentSessionQuery.queryKey, next)
      const binding = next.bindings.find((b) => b.id === bindingId)
      if (binding) onAccepted({ organizationName, binding })
    },
  })
  const leave = useMutation({
    mutationFn: () => callOperation(signOut, {}),
    onSuccess: async () => {
      queryClient.removeQueries()
      queryClient.setQueryData(currentSessionQuery.queryKey, null)
      await navigate({ to: "/auth/login", search: { invite: token } })
    },
  })
  const { person } = session

  return (
    <Form
      className="gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        accept.mutate()
      }}
    >
      <FieldGroup>
        <AuthHeading
          title={t("invite.title")}
          hint={t("invite.signedInHint")}
        />
        <Field>
          <FieldLabel htmlFor="email">{t("fields.email")}</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            value={person.email ?? ""}
            readOnly
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="name">{t("fields.fullName")}</FieldLabel>
          <Input
            id="name"
            name="fullName"
            type="text"
            value={`${person.firstName} ${person.lastName}`}
            readOnly
          />
        </Field>
        {accept.isError || leave.isError ? (
          <div role="alert" className="flex flex-col gap-1 text-center text-sm">
            <p className="font-medium text-destructive">
              {accept.isError ? t("invite.unusable.title") : t("failed")}
            </p>
            {accept.isError ? (
              <>
                <p className="text-muted-foreground">
                  {t("invite.unusable.text")}
                </p>
                <Link
                  href="/auth/invite-expired"
                  className="underline underline-offset-4"
                >
                  {t("invite.unusable.help")}
                </Link>
              </>
            ) : null}
          </div>
        ) : null}
        <Field>
          <Button type="submit" isDisabled={accept.isPending}>
            {t("invite.submit")}
          </Button>
          <Button
            variant="outline"
            isDisabled={leave.isPending}
            onPress={() => {
              leave.mutate()
            }}
          >
            {t("invite.otherAccount")}
          </Button>
        </Field>
      </FieldGroup>
    </Form>
  )
}

function AcceptedMessage({ accepted }: { accepted: Accepted }) {
  const { t } = useTranslation("public-auth")
  const navigate = useNavigate()
  return (
    <AuthMessage
      title={t("invite.accepted.title")}
      hint={t("invite.accepted.text", {
        organization: accepted.organizationName,
      })}
    >
      <Field>
        <Button
          onPress={() => {
            rememberBinding(accepted.binding)
            void navigate({ to: `/${shellOf(accepted.binding)}` })
          }}
        >
          {t("invite.accepted.go")}
        </Button>
      </Field>
    </AuthMessage>
  )
}

/**
 * Where the link of an invitation lands (ADR-028). The screen does not read the
 * invitation: it is the same for an address with an account, one without, a wrong
 * account and an old link, so the link tells a stranger nothing.
 */
export function InvitePage() {
  const { t } = useTranslation(["public-auth", "common"])
  const { token } = route.useSearch()
  const queryClient = useQueryClient()
  const session = useQuery(currentSessionQuery)
  const [accepted, setAccepted] = useState<Accepted | null>(null)

  return (
    <AuthLayout>
      {token === "" ? (
        <StateView
          kind="error"
          headingLevel={1}
          title={t("link.invalidTitle")}
          description={t("link.invalidText")}
        >
          <LinkButton href="/auth/login">{t("back")}</LinkButton>
        </StateView>
      ) : accepted ? (
        <AcceptedMessage accepted={accepted} />
      ) : session.isError ? (
        <LoadError retry={() => void session.refetch()} />
      ) : session.isPending ? (
        <LoadingState label={t("common:loading.label")} />
      ) : session.data ? (
        <SignedIn
          token={token}
          session={session.data}
          queryClient={queryClient}
          onAccepted={setAccepted}
        />
      ) : (
        <SignedOut token={token} />
      )}
    </AuthLayout>
  )
}
