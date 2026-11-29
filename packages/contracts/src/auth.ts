import { z } from "zod"

import { defineOperation, noInput } from "./operation"
import { currentSession } from "./person"
import { locale } from "./primitives"

/**
 * Rule for every new password (ADR-022): at least 8 characters with a small letter,
 * a capital letter and a digit. `pattern` also feeds the browser's own validation.
 */
export const passwordRules = {
  minLength: 8,
  pattern: String.raw`(?=.*\p{Ll})(?=.*\p{Lu})(?=.*\p{Nd}).{8,}`,
} as const

const newPassword = z
  .string()
  .regex(new RegExp(`^(?:${passwordRules.pattern})$`, "u"))

const personName = {
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().min(1),
}

const nothing = z.object({})

/** Mock mode only: stands in for the link in a mail. Null when nothing was sent. */
const previewLink = z.object({ previewToken: z.string().nullable() })

export const signIn = defineOperation("auth_sign_in_v1", {
  request: z.object({ email: z.email(), password: z.string().min(1) }),
  response: z.discriminatedUnion("status", [
    z.object({ status: z.literal("signed_in"), session: currentSession }),
    z.object({ status: z.literal("mfa_required"), challenge: z.string() }),
  ]),
})

/**
 * Sign-up opens an account for a new Google identity; sign-in only enters an
 * existing one (ADR-022).
 */
export const googleSignIn = defineOperation("auth_google_v1", {
  request: z.object({ intent: z.enum(["sign_in", "sign_up"]), locale }),
  response: currentSession,
})

export const signUp = defineOperation("auth_sign_up_v1", {
  request: z.object({
    ...personName,
    email: z.email(),
    password: newPassword,
    locale,
  }),
  // The answer is the same whether or not the address already has an account.
  response: previewLink,
})

export const verifyEmail = defineOperation("auth_verify_email_v1", {
  request: z.object({ token: z.string().min(1) }),
  response: currentSession,
})

export const resendVerification = defineOperation(
  "auth_verification_resend_v1",
  { request: z.object({ email: z.email() }), response: previewLink }
)

export const forgotPassword = defineOperation("auth_password_forgot_v1", {
  request: z.object({ email: z.email() }),
  // The answer is the same whether or not the address has an account.
  response: previewLink,
})

/** Uses the link once and closes the other sessions. */
export const resetPassword = defineOperation("auth_password_reset_v1", {
  request: z.object({ token: z.string().min(1), password: newPassword }),
  response: nothing,
})

/** A code of the authenticator app, or a recovery code. */
export const secondFactorCode = {
  app: { length: 6, pattern: String.raw`\d{6}` },
  recovery: { length: 9, pattern: String.raw`[A-Za-z0-9]{4}-[A-Za-z0-9]{4}` },
} as const

/**
 * Describes the challenge of a sign-in; without an id it opens one for the
 * signed-in person, who has to prove the second factor again (ADR-001).
 */
export const mfaChallenge = defineOperation("auth_mfa_challenge_v1", {
  request: z.object({ challenge: z.string().min(1).optional() }),
  response: z.object({
    challenge: z.string(),
    /** Mock mode only: codes that pass. */
    preview: z.object({ code: z.string(), recoveryCode: z.string() }),
  }),
})

/** `forbidden`: wrong code. `conflict`: too many wrong codes, sign in again. */
export const mfaVerify = defineOperation("auth_mfa_verify_v1", {
  request: z.object({
    challenge: z.string().min(1),
    code: z
      .string()
      .trim()
      .regex(
        new RegExp(
          `^(?:${secondFactorCode.app.pattern}|${secondFactorCode.recovery.pattern})$`
        )
      ),
  }),
  response: currentSession,
})

/** The role an invitation gives. */
export const invitationRole = z.enum([
  "owner",
  "org_manager",
  "center_manager",
  "staff",
  "instructor",
  "assistant",
  "member",
])
export type InvitationRole = z.infer<typeof invitationRole>

/** An invitation is the only way into an organization (ADR-004). */
export const invitationGet = defineOperation("auth_invitation_get_v1", {
  request: z.object({ token: z.string().min(1) }),
  response: z.discriminatedUnion("status", [
    z.object({
      status: z.literal("open"),
      organizationName: z.string(),
      role: invitationRole,
      email: z.email(),
      /** `existing`: the address already has an account, which signs in to join. */
      account: z.enum(["new", "existing"]),
      ...personName,
    }),
    z.object({ status: z.literal("expired"), organizationName: z.string() }),
  ]),
})

/** Opens the account of an invitation to a new address. `conflict`: it has one. */
export const invitationAccept = defineOperation("auth_invitation_accept_v1", {
  request: z.object({
    token: z.string().min(1),
    ...personName,
    password: newPassword,
    acceptTerms: z.literal(true),
  }),
  response: currentSession,
})

/**
 * The signed-in account joins the organization of its invitation: one person is one
 * account (ADR-001). `forbidden`: signed out, or signed in as someone else.
 */
export const invitationJoin = defineOperation("auth_invitation_join_v1", {
  request: z.object({ token: z.string().min(1) }),
  response: currentSession,
})

/** Asks the organization for a new invitation or for access. */
export const notifyOrganization = defineOperation(
  "auth_organization_notify_v1",
  {
    request: noInput,
    response: nothing,
  }
)
