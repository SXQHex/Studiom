/** Fixed values that open the sign-in screens in mock mode (ADR-007). */
export const sampleAuth = {
  /** The account the Google button stands for. */
  google: {
    firstName: "Ada",
    lastName: "Kaya",
    email: "ada.kaya.google@example.com",
  },
  secondFactor: { code: "123456", recoveryCode: "ABCD-1234" },
  invitation: {
    organizationId: "org_pro",
    token: "ornek-davet",
    expiredToken: "suresi-dolmus-davet",
  },
  /** An invitation to an address that already has an account (Ece, to Nefes Yoga). */
  accountInvitation: {
    organizationId: "org_starter",
    personId: "per_ece",
    token: "hesapli-davet",
  },
}
