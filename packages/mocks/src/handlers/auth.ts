import { signIn, signUp, verifyEmail } from "@workspace/contracts/auth"
import type { CurrentSession } from "@workspace/contracts/person"
import type { z } from "zod"

import { handle, problem, type Ids, type MockContext } from "./respond"

type SignUp = z.output<typeof signUp.request>

/**
 * E-mail sign-in and self sign-up (ADR-022). Passwords exist only for accounts made
 * during the session; the seeded sample people accept any password.
 */
export function authHandlers(
  context: MockContext,
  ids: Ids,
  currentSession: () => CurrentSession | null
) {
  const { db, auth, now } = context
  const pending = new Map<string, SignUp>()
  const passwords = new Map<string, string>()

  const accountOf = (email: string) =>
    db.people.findFirst((q) =>
      q.where({
        email: (value) => value.toLowerCase() === email.toLowerCase(),
        accountStatus: "active",
      })
    )

  const enter = (personId: string) => {
    auth.set(personId)
    return currentSession() ?? problem("internal")
  }

  return [
    handle(signIn, ({ email, password }) => {
      const person = accountOf(email)
      if (!person) return problem("forbidden")
      const known = passwords.get(person.id)
      if (known !== undefined && known !== password) return problem("forbidden")
      return enter(person.id)
    }),
    handle(signUp, (input) => {
      if (accountOf(input.email)) return { previewToken: null }
      const token = ids("verify")
      pending.set(token, input)
      return { previewToken: token }
    }),
    handle(verifyEmail, async ({ token }) => {
      const request = pending.get(token)
      if (!request) return problem("not_found")
      pending.delete(token)
      const person = await db.people.create({
        id: ids("per"),
        firstName: request.firstName,
        lastName: request.lastName,
        email: request.email,
        phone: null,
        locale: request.locale,
        accountStatus: "active",
        createdAt: now().toISOString(),
      })
      passwords.set(person.id, request.password)
      return enter(person.id)
    }),
  ]
}
