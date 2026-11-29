import {
  forgotPassword,
  googleSignIn,
  invitationAccept,
  invitationGet,
  invitationJoin,
  invitationRole,
  mfaChallenge,
  mfaVerify,
  notifyOrganization,
  resendVerification,
  resetPassword,
  signIn,
  signUp,
  verifyEmail,
} from "@workspace/contracts/auth"
import type { CurrentSession } from "@workspace/contracts/person"
import type { z } from "zod"

import { sampleAuth } from "../sample-auth"
import { handle, problem, type Ids, type MockContext } from "./respond"

type SignUp = z.output<typeof signUp.request>

/** How long a password reset link works. */
const resetLinkMs = 30 * 60 * 1000
const wrongCodeLimit = 5

interface Challenge {
  personId: string
  purpose: "sign_in" | "platform"
  failures: number
}

/**
 * Sign-in, self sign-up, password reset, second factor and invitations (ADR-022).
 * Passwords exist only for accounts that set one during the session; the seeded sample
 * people accept any password.
 */
export function authHandlers(
  context: MockContext,
  ids: Ids,
  currentSession: () => CurrentSession | null
) {
  const { db, auth, now } = context
  const pending = new Map<string, SignUp>()
  const passwords = new Map<string, string>()
  const resets = new Map<string, { personId: string; expiresAt: number }>()
  const challenges = new Map<string, Challenge>()

  const accountOf = (email: string) =>
    db.people.findFirst((q) =>
      q.where({
        email: (value) => value.toLowerCase() === email.toLowerCase(),
        accountStatus: "active",
      })
    )

  const session = () => currentSession() ?? problem("internal")

  const enter = (personId: string) => {
    auth.set(personId)
    return session()
  }

  const createAccount = (
    values: Pick<SignUp, "firstName" | "lastName" | "email" | "locale">
  ) =>
    db.people.create({
      ...values,
      id: ids("per"),
      phone: null,
      accountStatus: "active",
      createdAt: now().toISOString(),
    })

  const askToVerify = (input: SignUp) => {
    const token = ids("verify")
    pending.set(token, input)
    return { previewToken: token }
  }

  const openChallenge = (
    personId: string,
    purpose: Challenge["purpose"]
  ): string => {
    const id = ids("mfa")
    challenges.set(id, { personId, purpose, failures: 0 })
    return id
  }

  /**
   * The sample invitations: one for an invited member of the Pro organization, who has
   * no account yet, and one for a person who has one (ADR-001).
   */
  const sampleInvitations = new Map(
    [
      { ...sampleAuth.invitation, personId: undefined },
      sampleAuth.accountInvitation,
    ].flatMap(({ token, organizationId, personId }) => {
      const binding = db.bindings.findFirst((q) =>
        q.where({
          organizationId,
          status: "invited",
          ...(personId === undefined ? {} : { personId }),
        })
      )
      return binding ? [[token, binding.id] as const] : []
    })
  )

  const organizationName = (id: string) =>
    db.organizations.findFirst((q) => q.where({ id }))?.name ?? ""

  const openInvitation = (token: string) => {
    const bindingId = sampleInvitations.get(token)
    if (bindingId === undefined) return null
    // Read again: accepting changes the records.
    const binding = db.bindings.findFirst((q) =>
      q.where({ id: bindingId, status: "invited" })
    )
    const person =
      binding && db.people.findFirst((q) => q.where({ id: binding.personId }))
    if (!binding || !person || binding.scope === "platform") return null
    return { binding, person, existing: person.accountStatus === "active" }
  }

  const activate = (bindingId: string) =>
    db.bindings.update((q) => q.where({ id: bindingId }), {
      data(draft) {
        draft.status = "active"
      },
    })

  return [
    handle(signIn, ({ email, password }) => {
      const person = accountOf(email)
      if (!person) return problem("forbidden")
      const known = passwords.get(person.id)
      if (known !== undefined && known !== password) return problem("forbidden")
      // Platform accounts have the second factor on.
      const platform = db.bindings.findFirst((q) =>
        q.where({ personId: person.id, scope: "platform", status: "active" })
      )
      if (platform) {
        auth.set(null)
        return {
          status: "mfa_required" as const,
          challenge: openChallenge(person.id, "sign_in"),
        }
      }
      auth.set(person.id)
      const entered = currentSession()
      return entered
        ? { status: "signed_in" as const, session: entered }
        : problem("internal")
    }),

    handle(googleSignIn, async ({ intent, locale }) => {
      const account = accountOf(sampleAuth.google.email)
      if (account) return enter(account.id)
      if (intent === "sign_in") return problem("forbidden")
      const person = await createAccount({ ...sampleAuth.google, locale })
      return enter(person.id)
    }),

    handle(signUp, (input) =>
      accountOf(input.email) ? { previewToken: null } : askToVerify(input)
    ),
    handle(resendVerification, ({ email }) => {
      const waiting = [...pending].find(
        ([, input]) => input.email.toLowerCase() === email.toLowerCase()
      )
      if (!waiting) return { previewToken: null }
      const [oldToken, input] = waiting
      pending.delete(oldToken)
      return askToVerify(input)
    }),
    handle(verifyEmail, async ({ token }) => {
      const request = pending.get(token)
      if (!request) return problem("not_found")
      pending.delete(token)
      const { password, ...values } = request
      const person = await createAccount(values)
      passwords.set(person.id, password)
      return enter(person.id)
    }),

    handle(forgotPassword, ({ email }) => {
      const person = accountOf(email)
      if (!person) return { previewToken: null }
      const token = ids("reset")
      resets.set(token, {
        personId: person.id,
        expiresAt: now().getTime() + resetLinkMs,
      })
      return { previewToken: token }
    }),
    handle(resetPassword, ({ token, password }) => {
      const link = resets.get(token)
      if (!link || link.expiresAt < now().getTime()) return problem("not_found")
      resets.delete(token)
      passwords.set(link.personId, password)
      auth.set(null)
      return {}
    }),

    handle(mfaChallenge, ({ challenge }) => {
      if (challenge !== undefined) {
        return challenges.has(challenge)
          ? { challenge, preview: sampleAuth.secondFactor }
          : problem("not_found")
      }
      const personId = auth.get()
      if (personId === null) return problem("forbidden")
      return {
        challenge: openChallenge(personId, "platform"),
        preview: sampleAuth.secondFactor,
      }
    }),
    handle(mfaVerify, ({ challenge: id, code }) => {
      const challenge = challenges.get(id)
      if (!challenge) return problem("not_found")
      const { code: appCode, recoveryCode } = sampleAuth.secondFactor
      if (code !== appCode && code.toUpperCase() !== recoveryCode) {
        challenge.failures += 1
        if (challenge.failures < wrongCodeLimit) return problem("forbidden")
        challenges.delete(id)
        auth.set(null)
        return problem("conflict")
      }
      challenges.delete(id)
      if (challenge.purpose === "sign_in") return enter(challenge.personId)
      if (auth.get() !== challenge.personId) return problem("not_found")
      auth.verifyPlatform()
      return session()
    }),

    handle(invitationGet, ({ token }) => {
      if (token === sampleAuth.invitation.expiredToken) {
        return {
          status: "expired" as const,
          organizationName: organizationName(
            sampleAuth.invitation.organizationId
          ),
        }
      }
      const invitation = openInvitation(token)
      if (!invitation) return problem("not_found")
      const { binding, person, existing } = invitation
      return {
        status: "open" as const,
        organizationName: organizationName(binding.organizationId),
        role: invitationRole.parse(
          binding.scope === "member" ? "member" : binding.role
        ),
        email: person.email,
        account: existing ? ("existing" as const) : ("new" as const),
        firstName: person.firstName,
        lastName: person.lastName,
      }
    }),
    handle(invitationAccept, async (input) => {
      const invitation = openInvitation(input.token)
      if (!invitation) return problem("not_found")
      const { binding, person, existing } = invitation
      // The account exists: it signs in and joins instead.
      if (existing) return problem("conflict")
      await db.people.update((q) => q.where({ id: person.id }), {
        data(draft) {
          draft.firstName = input.firstName
          draft.lastName = input.lastName
          draft.accountStatus = "active"
        },
      })
      await activate(binding.id)
      passwords.set(person.id, input.password)
      return enter(person.id)
    }),
    handle(invitationJoin, async ({ token }) => {
      const invitation = openInvitation(token)
      if (!invitation) return problem("not_found")
      if (auth.get() !== invitation.person.id) return problem("forbidden")
      await activate(invitation.binding.id)
      return session()
    }),

    handle(notifyOrganization, () => ({})),
  ]
}
