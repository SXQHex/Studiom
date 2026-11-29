const key = "studiom.pendingInvite"

/**
 * The invitation a person signs up for. Kept for this tab only: after the e-mail is
 * verified in the same tab the person returns to it; another tab starts from the link
 * of the invitation again (ADR-028).
 */
export function rememberInvite(token: string) {
  try {
    sessionStorage.setItem(key, token)
  } catch {
    // Without storage the person opens the link of the invitation again.
  }
}

/** The remembered invitation, once. */
export function takeInvite(): string {
  try {
    const token = sessionStorage.getItem(key) ?? ""
    sessionStorage.removeItem(key)
    return token
  } catch {
    return ""
  }
}
