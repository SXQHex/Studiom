import { z } from "zod"

import { defineOperation } from "./operation"
import { currentSession } from "./person"
import { locale } from "./primitives"

/** Password rules of self sign-up (ADR-022). */
export const passwordRules = {
  minLength: 10,
  letter: /\p{L}/u,
  digit: /\d/,
} as const

const newPassword = z
  .string()
  .min(passwordRules.minLength)
  .regex(passwordRules.letter)
  .regex(passwordRules.digit)

export const signIn = defineOperation("auth_sign_in_v1", {
  request: z.object({ email: z.email(), password: z.string().min(1) }),
  response: currentSession,
})

export const signUp = defineOperation("auth_sign_up_v1", {
  request: z.object({
    firstName: z.string().trim().min(1),
    lastName: z.string().trim().min(1),
    email: z.email(),
    password: newPassword,
    acceptTerms: z.literal(true),
    locale,
  }),
  // The answer is the same whether or not the address already has an account.
  response: z.object({
    /** Mock mode only: stands in for the link in the verification mail. */
    previewToken: z.string().nullable(),
  }),
})

export const verifyEmail = defineOperation("auth_verify_email_v1", {
  request: z.object({ token: z.string().min(1) }),
  response: currentSession,
})
