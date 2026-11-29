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
    /** To an address without an account (Yaren, to Ritim). */
    token: "ornek-davet",
    personId: "per_invitee",
    organizationId: "org_pro",
    /** To an address that has an account (Ece, to Nefes Yoga). */
    accountToken: "hesapli-davet",
    accountPersonId: "per_ece",
    accountOrganizationId: "org_starter",
    /** Seven days have passed; it never opens, whoever presses accept. */
    expiredToken: "suresi-dolmus-davet",
  },
}
