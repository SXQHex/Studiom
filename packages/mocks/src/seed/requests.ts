import { id } from "@workspace/contracts/primitives"
import { z } from "zod"

/**
 * Mock-only record behind Özel ders talepleri (target `talepler`): a published document a
 * member has not accepted in its current version yet. The desk cannot book them until they
 * accept it themselves (target Belgeler, `SHARED.pendingDocs`).
 */
export const pendingDocument = z.object({
  personId: id,
  organizationId: id,
  /** "Kayıt ve katılım şartları v3". */
  name: z.string().min(1),
})
export type PendingDocument = z.infer<typeof pendingDocument>
