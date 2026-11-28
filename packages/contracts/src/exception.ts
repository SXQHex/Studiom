import { z } from "zod"

import { defineOperation, listResponse } from "./operation"
import { id, money, utcDateTime } from "./primitives"

export const exceptionKinds = [
  "retroactive_attendance",
  "discount",
  "free_grant",
  "price_deviation",
  "credit_adjustment",
  "debt_correction",
  "refund",
  "credit_forfeit",
] as const

/** An action that needs a reason and shows up in the organization's exceptions (ADR-003). */
export const exceptionEvent = z.object({
  id,
  organizationId: id,
  centerId: id,
  kind: z.enum(exceptionKinds),
  actorPersonId: id,
  /** The binding the actor used (ADR-001). */
  actorBindingId: id,
  /** null when no single person is concerned, such as a center price. */
  subjectPersonId: id.nullable(),
  packageId: id.nullable(),
  /** The money involved: the sale price, the refund or the new debt. */
  amount: money.nullable(),
  reason: z.string().min(1),
  createdAt: utcDateTime,
})
export type ExceptionEvent = z.infer<typeof exceptionEvent>

export const exceptionsList = defineOperation("exceptions_list_v1", {
  request: z.object({ organizationId: id, centerId: id.optional() }),
  response: listResponse(exceptionEvent),
})
