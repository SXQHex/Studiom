import {
  forgotPassword,
  googleSignIn,
  invitationAccept,
  mfaChallenge,
  mfaVerify,
  resendVerification,
  resetPassword,
  signIn,
  signOut,
  signUp,
  verifyEmail,
} from "@workspace/contracts/auth"
import type { Operation } from "@workspace/contracts/operation"
import { sessionCurrent, signInAs } from "@workspace/contracts/person"
import { afterAll, beforeAll, describe, expect, test } from "vitest"
import type { z } from "zod"

import { createMockServer } from "../node"
import { sampleAuth } from "../sample-auth"

const started = new Date()
const mock = await createMockServer(started)
beforeAll(() => mock.server.listen({ onUnhandledFrame: "error" }))
afterAll(() => mock.server.close())

async function call(op: Operation, body: z.input<Operation["request"]>) {
  const response = await fetch(`http://localhost${op.path}`, {
    method: "POST",
    body: JSON.stringify(body),
  })
  const answer: unknown = await response.json()
  return { status: response.status, body: answer }
}

const platformEmail = async () => {
  const session = signInAs.response.parse(
    (await call(signInAs, { personId: "per_selin" })).body
  )
  mock.signIn(null)
  if (session.person.email === null) throw new Error("per_selin has no e-mail")
  return session.person.email
}

const form = {
  firstName: "Lale",
  lastName: "Aksoy",
  email: "lale@example.com",
  password: "Dans-Gecesi-2026",
  locale: "tr",
}

const ask = async (email: string) =>
  forgotPassword.response.parse((await call(forgotPassword, { email })).body)
    .previewToken

const challengeOf = async () => {
  const email = await platformEmail()
  // The reset test gave this account a password.
  const answer = signIn.response.parse(
    (await call(signIn, { email, password: "Yeni-Parola-9" })).body
  )
  if (answer.status !== "mfa_required") throw new Error("expected a code")
  return answer.challenge
}

describe("self sign-up", () => {
  test("an account exists only after the address is verified", async () => {
    const asked = signUp.response.parse((await call(signUp, form)).body)
    expect(asked.previewToken).not.toBeNull()
    expect((await call(signIn, form)).status).toBe(403)

    // A new link replaces the first one.
    const resent = resendVerification.response.parse(
      (await call(resendVerification, { email: form.email })).body
    )
    expect(
      (await call(verifyEmail, { token: asked.previewToken })).status
    ).toBe(404)

    const verified = await call(verifyEmail, { token: resent.previewToken })
    const session = verifyEmail.response.parse(verified.body)
    expect(session.person.email).toBe(form.email)
    expect(session.bindings).toEqual([])

    expect((await call(signIn, form)).status).toBe(200)
    expect(
      (await call(signIn, { ...form, password: "Yanlis-Parola-1" })).status
    ).toBe(403)
    // The link works once.
    const again = await call(verifyEmail, { token: resent.previewToken })
    expect(again.status).toBe(404)
  })

  test("a taken address gets the same answer, without a new account", async () => {
    const taken = await call(signUp, { ...form, email: "lale@example.com" })
    expect(taken).toEqual({ status: 200, body: { previewToken: null } })
  })

  test.each([
    ["short", "Kisa123"],
    ["without a capital", "dans-gecesi-1"],
    ["without a small letter", "DANS-GECESI-1"],
    ["without a digit", "Dans-Gecesi"],
  ])("a password %s is invalid", async (_, password) => {
    expect((await call(signUp, { ...form, password })).status).toBe(400)
  })

  test("Turkish letters count as capital and small letters", async () => {
    const answer = await call(signUp, {
      ...form,
      email: "ilke@example.com",
      password: "İğneoya1",
    })
    expect(answer.status).toBe(200)
  })
})

describe("Google", () => {
  test("sign-in enters only an existing account; sign-up opens one", async () => {
    const intent = { intent: "sign_in", locale: "tr" }
    expect((await call(googleSignIn, intent)).status).toBe(403)
    const opened = googleSignIn.response.parse(
      (await call(googleSignIn, { ...intent, intent: "sign_up" })).body
    )
    expect(opened.person.email).toBe(sampleAuth.google.email)
    const entered = googleSignIn.response.parse(
      (await call(googleSignIn, intent)).body
    )
    expect(entered.person.id).toBe(opened.person.id)
  })
})

describe("password reset", () => {
  test("an unknown address gets no link", async () => {
    expect(await ask("yok@example.com")).toBeNull()
  })

  test("the link works once and signs the other sessions out", async () => {
    const email = await platformEmail()
    mock.signIn("per_selin")
    const token = await ask(email)
    const password = "Yeni-Parola-9"
    expect((await call(resetPassword, { token, password })).status).toBe(200)
    expect((await call(sessionCurrent, {})).body).toBeNull()
    expect((await call(resetPassword, { token, password })).status).toBe(404)
    expect(
      (await call(signIn, { email, password: "Eski-Parola-9" })).status
    ).toBe(403)
    expect((await call(signIn, { email, password })).status).toBe(200)
  })

  test("the link expires after 30 minutes", async () => {
    const token = await ask(await platformEmail())
    mock.setNow(new Date(started.getTime() + 31 * 60 * 1000))
    const late = await call(resetPassword, { token, password: "Gec-Kaldim-1" })
    mock.setNow(started)
    expect(late.status).toBe(404)
  })
})

describe("second factor", () => {
  test("a Platform account signs in only with a code", async () => {
    const challenge = await challengeOf()
    expect((await call(sessionCurrent, {})).body).toBeNull()
    expect((await call(mfaVerify, { challenge, code: "000000" })).status).toBe(
      403
    )
    const done = await call(mfaVerify, {
      challenge,
      code: sampleAuth.secondFactor.recoveryCode.toLowerCase(),
    })
    const session = mfaVerify.response.parse(done.body)
    expect(session.person.id).toBe("per_selin")
    // The Platform shell asks again (ADR-001).
    expect(session.platformVerified).toBe(false)
  })

  test("five wrong codes end the attempt", async () => {
    const challenge = await challengeOf()
    const wrong = { challenge, code: "000000" }
    const early = await Promise.all(
      Array.from({ length: 4 }, () => call(mfaVerify, wrong))
    )
    expect(early.map((answer) => answer.status)).toEqual([403, 403, 403, 403])
    expect((await call(mfaVerify, wrong)).status).toBe(409)
    expect((await call(mfaChallenge, { challenge })).status).toBe(404)
  })

  test("the signed-in person verifies again for Platform", async () => {
    expect((await call(mfaChallenge, {})).status).toBe(403)
    mock.signIn("per_selin")
    const { challenge, preview } = mfaChallenge.response.parse(
      (await call(mfaChallenge, {})).body
    )
    const session = mfaVerify.response.parse(
      (await call(mfaVerify, { challenge, code: preview.code })).body
    )
    expect(session.platformVerified).toBe(true)
    // Another sign-in starts unverified.
    mock.signIn("per_selin")
    const next = sessionCurrent.response.parse(
      (await call(sessionCurrent, {})).body
    )
    expect(next?.platformVerified).toBe(false)
  })
})

const accept = (token: string) => call(invitationAccept, { token })
const bindingsOf = async () =>
  sessionCurrent.response.parse((await call(sessionCurrent, {})).body)
    ?.bindings ?? []

describe("invitation", () => {
  const invitation = sampleAuth.invitation
  test("nobody is signed in: nothing opens", async () => {
    mock.signIn(null)
    expect((await accept(invitation.token)).status).toBe(403)
  })

  test("every invitation the account cannot use answers the same", async () => {
    // Unknown, expired, used and sent to another address: no way to tell them apart.
    mock.signIn("per_mert")
    const before = await bindingsOf()
    const answers = await Promise.all(
      [
        "gecersiz",
        invitation.expiredToken,
        invitation.token,
        invitation.accountToken,
      ].map(accept)
    )
    expect(answers).toEqual(Array(4).fill(answers[0]))
    expect(answers[0]?.status).toBe(404)
    expect(await bindingsOf()).toEqual(before)
  })

  test("an account that exists accepts and keeps its other bindings", async () => {
    mock.signIn(invitation.accountPersonId)
    const before = await bindingsOf()
    const answer = invitationAccept.response.parse(
      (await accept(invitation.accountToken)).body
    )
    expect(answer.organizationName).toBe("Nefes Yoga")
    expect(answer.session.bindings).toHaveLength(before.length + 1)
    expect(answer.session.bindings).toContainEqual(
      expect.objectContaining({
        id: answer.bindingId,
        organizationId: invitation.accountOrganizationId,
        status: "active",
      })
    )
    // Used once.
    expect((await accept(invitation.accountToken)).status).toBe(404)
  })

  test("signing up with the invited address takes up its record, then accepts", async () => {
    mock.signIn(null)
    const invited = (await call(signInAs, { personId: invitation.personId }))
      .status
    // An invited address has no account to sign in to yet.
    expect(invited).toBe(404)

    const email = "yaren.acar@example.com"
    const asked = signUp.response.parse(
      (
        await call(signUp, {
          firstName: "Yaren",
          lastName: "Acar",
          email,
          password: "Dans-Gecesi-1",
          locale: "tr",
        })
      ).body
    )
    if (asked.previewToken === null) throw new Error("expected a link")
    const session = verifyEmail.response.parse(
      (await call(verifyEmail, { token: asked.previewToken })).body
    )
    // The person that was invited, not a second one.
    expect(session.person.id).toBe(invitation.personId)
    expect(session.bindings).toEqual([])

    const answer = invitationAccept.response.parse(
      (await accept(invitation.token)).body
    )
    expect(answer.session.bindings).toMatchObject([
      { scope: "member", organizationId: invitation.organizationId },
    ])
  })

  test("signing out ends the session", async () => {
    mock.signIn("per_mert")
    expect((await call(signOut, {})).status).toBe(200)
    expect((await call(sessionCurrent, {})).body).toBeNull()
  })
})
