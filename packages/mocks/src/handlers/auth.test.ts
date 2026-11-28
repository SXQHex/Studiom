import { signIn, signUp, verifyEmail } from "@workspace/contracts/auth"
import type { Operation } from "@workspace/contracts/operation"
import { afterAll, beforeAll, describe, expect, test } from "vitest"
import type { z } from "zod"

import { createMockServer } from "../node"

const mock = await createMockServer()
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

const form = {
  firstName: "Lale",
  lastName: "Aksoy",
  email: "lale@example.com",
  password: "dans-dersi-2026",
  acceptTerms: true,
  locale: "tr",
}

describe("self sign-up", () => {
  test("an account exists only after the address is verified", async () => {
    const asked = signUp.response.parse((await call(signUp, form)).body)
    expect(asked.previewToken).not.toBeNull()
    expect((await call(signIn, form)).status).toBe(403)

    const verified = await call(verifyEmail, { token: asked.previewToken })
    const session = verifyEmail.response.parse(verified.body)
    expect(session.person.email).toBe(form.email)
    expect(session.bindings).toEqual([])

    expect((await call(signIn, form)).status).toBe(200)
    expect(
      (await call(signIn, { ...form, password: "yanlis-parola-1" })).status
    ).toBe(403)
    // The link works once.
    const again = await call(verifyEmail, { token: asked.previewToken })
    expect(again.status).toBe(404)
  })

  test("a taken address gets the same answer, without a new account", async () => {
    const taken = await call(signUp, { ...form, email: "lale@example.com" })
    expect(taken).toEqual({ status: 200, body: { previewToken: null } })
  })

  test("weak passwords and refused terms are invalid", async () => {
    const weak = await call(signUp, { ...form, password: "kisa1" })
    expect(weak.status).toBe(400)
    const refused = await call(signUp, { ...form, acceptTerms: false })
    expect(refused.status).toBe(400)
  })
})
