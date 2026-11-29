import type { Money } from "@workspace/contracts/primitives"
import type { Tenant } from "@workspace/contracts/platform"

export interface PlatformFigures {
  total: number
  active: number
  trials: Tenant[]
  suspended: Tenant[]
  /** List price of the plans of active organizations, one sum per currency. */
  monthlyRevenue: Money[]
}

/** The overview's figures, counted from the tenant list. */
export function platformFigures(tenants: readonly Tenant[]): PlatformFigures {
  const active = tenants.filter((t) => t.organization.status === "active")
  const sums = new Map<Money["currency"], number>()
  for (const { priceMonthly } of active) {
    sums.set(
      priceMonthly.currency,
      (sums.get(priceMonthly.currency) ?? 0) + priceMonthly.amountMinor
    )
  }
  return {
    total: tenants.length,
    active: active.length,
    trials: tenants.filter((t) => t.organization.status === "trial"),
    suspended: tenants.filter((t) => t.organization.status === "suspended"),
    monthlyRevenue: [...sums].map(([currency, amountMinor]) => ({
      amountMinor,
      currency,
    })),
  }
}
