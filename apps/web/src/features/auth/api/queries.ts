import { queryOptions } from "@tanstack/react-query"
import { invitationGet, mfaChallenge } from "@workspace/contracts/auth"

import { callOperation } from "@/lib/api/client"

/**
 * The second factor challenge of a sign-in, or a new one for the signed-in person.
 * Never reused: every visit asks again.
 */
export const challengeQuery = (challenge: string | undefined) =>
  queryOptions({
    queryKey: ["auth", "challenge", challenge ?? "new"],
    queryFn: () =>
      callOperation(mfaChallenge, challenge === undefined ? {} : { challenge }),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
    retry: false,
  })

export const invitationQuery = (token: string) =>
  queryOptions({
    queryKey: ["auth", "invitation", token],
    queryFn: () => callOperation(invitationGet, { token }),
    retry: false,
  })
