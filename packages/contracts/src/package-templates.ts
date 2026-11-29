import { z } from "zod"

import { packageTemplate } from "./commerce"
import { defineOperation, listResponse } from "./operation"
import { currency, id } from "./primitives"

/**
 * Organizasyon › Tanımlar › Paketler (T31). A template keeps every version it
 * had: a change writes a new version for new sales, while rights already sold
 * keep the version they were bought with (ADR-004).
 */

export const packageTemplateName = z.string().trim().min(2).max(60)

/** The newest version of a template with what it is used for. */
export const packageTemplateRow = packageTemplate.extend({
  /** Rights still running (active or frozen), on any version. */
  activeRights: z.number().int().nonnegative(),
  /** Of those, the rights bought on an earlier version. */
  olderVersionRights: z.number().int().nonnegative(),
  /** Sales in the last 30 days. */
  recentSales: z.number().int().nonnegative(),
})
export type PackageTemplateRow = z.infer<typeof packageTemplateRow>

export const packageTemplateRowsList = defineOperation(
  "package_template_rows_list_v1",
  {
    request: z.object({ organizationId: id }),
    response: listResponse(packageTemplateRow),
  }
)

/**
 * Creates a template (no `id`) or writes its next version. Every center it is
 * sold at must sell in the price's currency.
 */
export const packageTemplateSave = defineOperation("package_template_save_v1", {
  request: z.object({
    organizationId: id,
    id: id.optional(),
    name: packageTemplateName,
    kind: packageTemplate.shape.kind,
    disciplineIds: packageTemplate.shape.disciplineIds,
    credits: packageTemplate.shape.credits,
    validityDays: packageTemplate.shape.validityDays,
    freezeDays: packageTemplate.shape.freezeDays,
    cancelHours: packageTemplate.shape.cancelHours,
    centerIds: packageTemplate.shape.centerIds,
    suggestedPrice: z.object({
      amountMinor: z.number().int().positive(),
      currency,
    }),
    makeup: packageTemplate.shape.makeup,
  }),
  response: packageTemplate,
})

/** Archiving stops new sales; rights already sold run until they end. */
export const packageTemplateStatusSet = defineOperation(
  "package_template_status_set_v1",
  {
    request: z.object({ id, status: packageTemplate.shape.status }),
    response: packageTemplate,
  }
)
