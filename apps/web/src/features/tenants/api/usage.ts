import { limitKeys, type LimitKey } from "@workspace/contracts/plan"
import type { Tenant } from "@workspace/contracts/platform"

export interface LimitUsage {
  key: LimitKey
  used: number
  max: number
}

/** Share of a limit at which the platform team is warned. */
const nearLimitShare = 0.8

/** The limited keys (above one unit) a tenant uses at least `share` of, fullest first. */
export function limitsNearlyFull(
  tenant: Tenant,
  share = nearLimitShare
): LimitUsage[] {
  return limitKeys
    .flatMap((key): LimitUsage[] => {
      const limit = tenant.limits[key]
      // A one-unit limit is the plan's shape, not growth: Starter has one room by design.
      if (limit.kind === "unlimited" || limit.max <= 1) return []
      const used = tenant.usage[key]
      return used / limit.max >= share ? [{ key, used, max: limit.max }] : []
    })
    .toSorted((a, b) => b.used / b.max - a.used / a.max)
}
