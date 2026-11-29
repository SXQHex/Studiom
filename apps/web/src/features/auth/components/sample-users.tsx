import { useMutation, useQuery } from "@tanstack/react-query"
import { signInAs } from "@workspace/contracts/person"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { LoadingState } from "@workspace/ui/components/loading-state"
import { StateView } from "@workspace/ui/components/state-view"

import { callOperation } from "@/lib/api/client"
import { sampleUsersQuery } from "@/features/bindings/api/queries"

import { useSignedIn } from "./use-signed-in"

/** Mock mode: sign in as one of the sample people (ADR-007). */
export function SampleUsers({ invite = "" }: { invite?: string }) {
  const { t } = useTranslation(["public-auth", "common"])
  const signedIn = useSignedIn(invite)
  const users = useQuery(sampleUsersQuery)
  const signIn = useMutation({
    mutationFn: (personId: string) => callOperation(signInAs, { personId }),
    onSuccess: (session) => signedIn(session),
  })

  return (
    <section className="flex flex-col gap-3 border-t pt-6">
      <div className="flex flex-col gap-1">
        <h2 id="sample-users" className="font-semibold">
          {t("sample.title")}
        </h2>
        <p className="text-sm text-muted-foreground">{t("sample.hint")}</p>
      </div>
      {users.isPending ? (
        <LoadingState label={t("common:loading.label")} />
      ) : null}
      {users.isError ? (
        <StateView
          kind="error"
          title={t("common:error.dataTitle")}
          description={t("common:error.description")}
        >
          <Button onPress={() => void users.refetch()}>
            {t("common:error.retry")}
          </Button>
        </StateView>
      ) : null}
      {signIn.isError ? <p role="alert">{t("login.failed")}</p> : null}
      {users.data ? (
        <ul aria-labelledby="sample-users" className="flex flex-col gap-2">
          {users.data.items.map((user) => (
            <li key={user.personId}>
              <Button
                variant="outline"
                className="h-auto w-full flex-col items-start gap-0.5 py-2 text-start whitespace-normal"
                isDisabled={signIn.isPending}
                onPress={() => {
                  signIn.mutate(user.personId)
                }}
              >
                <span>{user.name}</span>
                <span className="text-xs text-muted-foreground">
                  {user.label}
                </span>
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
