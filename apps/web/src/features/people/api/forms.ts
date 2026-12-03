import { z } from "zod"

/**
 * The invitation sheet: an address and whether the member starts active. An empty
 * address is refused before sending, as the target says "E-posta zorunlu".
 */
export const inviteForm = z.object({
  email: z.string().trim(),
  activate: z.boolean(),
})
