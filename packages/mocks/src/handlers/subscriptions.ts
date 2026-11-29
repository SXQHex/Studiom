import {
  graceLimitDays,
  planVersionPublish,
  subscriptionGraceGrant,
  subscriptionPlanChange,
  subscriptionTrialExtend,
  type Subscription,
  type SubscriptionRow,
} from "@workspace/contracts/platform"

import { limitKeys, type Plan } from "@workspace/contracts/plan"

import type { MockDb } from "../store"
import { createPlatformAudit } from "./platform-audit"
import {
  handle,
  problem,
  refuse,
  type Ids,
  type MockContext,
  type WriteQueue,
} from "./respond"

const dayMs = 86_400_000

/** The commercial terms of a plan version, in a fixed order, to tell whether an edit changed them. */
function termsOf(
  plan: Pick<Plan, "limits" | "features" | "priceMonthly" | "priceYearly">
) {
  return JSON.stringify([
    limitKeys.map((key) => plan.limits[key]),
    plan.features.toSorted(),
    plan.priceMonthly,
    plan.priceYearly,
  ])
}

/** A subscription with its organization's and plan's names. */
export function subscriptionRowOf(
  db: MockDb,
  subscription: Subscription
): SubscriptionRow | null {
  const organization = db.organizations.findFirst((q) =>
    q.where({ id: subscription.organizationId })
  )
  const plan = db.plans.findFirst((q) =>
    q.where({ id: subscription.planId, version: subscription.planVersion })
  )
  if (!organization || !plan) return null
  return {
    subscription,
    organizationName: organization.name,
    planName: plan.name,
  }
}

/**
 * Plan changes and trial extensions show their result; who may make them, the
 * proration and the invoice are the backend's (ADR-024).
 */
export function subscriptionHandlers(
  context: MockContext,
  write: WriteQueue,
  ids: Ids
) {
  const { db, now, auth } = context
  const record = createPlatformAudit(context, ids)
  const subscriptionOf = (organizationId: string) =>
    db.subscriptions.findFirst((q) => q.where({ organizationId }))

  return [
    handle(subscriptionPlanChange, ({ organizationId, planId, cycle }) =>
      write(async () => {
        const current = subscriptionOf(organizationId)
        if (!current) return problem("not_found")
        if (current.planId === planId && current.cycle === cycle) {
          return refuse("same_plan")
        }
        // New subscriptions and renewals take the plan's latest version (ADR-010).
        const plan = db.plans
          .findMany((q) => q.where({ id: planId }), {
            orderBy: { version: "desc" },
          })
          .at(0)
        if (!plan) return problem("not_found")
        const updated = await db.subscriptions.update(
          (q) => q.where({ organizationId }),
          {
            data(draft) {
              draft.planId = plan.id
              draft.planVersion = plan.version
              draft.cycle = cycle
              draft.price =
                cycle === "yearly" ? plan.priceYearly : plan.priceMonthly
            },
          }
        )
        await db.organizations.update((q) => q.where({ id: organizationId }), {
          data(draft) {
            draft.planId = plan.id
            draft.planVersion = plan.version
          },
        })
        await record("plan_change", organizationId, plan.name)
        return (
          (updated && subscriptionRowOf(db, updated)) ?? problem("internal")
        )
      })
    ),

    handle(subscriptionTrialExtend, ({ organizationId, days }) =>
      write(async () => {
        const current = subscriptionOf(organizationId)
        if (!current) return problem("not_found")
        if (current.status !== "trialing") return refuse("not_trialing")
        const ends = new Date(
          Date.parse(current.periodEndsAt) + days * dayMs
        ).toISOString()
        const updated = await db.subscriptions.update(
          (q) => q.where({ organizationId }),
          {
            data(draft) {
              draft.periodEndsAt = ends
            },
          }
        )
        await db.organizations.update((q) => q.where({ id: organizationId }), {
          data(draft) {
            draft.trialEndsAt = ends
          },
        })
        await record("trial_extend", organizationId, null, days)
        return (
          (updated && subscriptionRowOf(db, updated)) ?? problem("internal")
        )
      })
    ),

    handle(subscriptionGraceGrant, ({ organizationId, days, reason }) =>
      write(async () => {
        const current = subscriptionOf(organizationId)
        if (!current) return problem("not_found")
        if (current.status !== "past_due") return refuse("not_past_due")
        if (current.graceDays + days > graceLimitDays) {
          return refuse("grace_limit")
        }
        // The first grant runs from today, not from the missed renewal.
        // A later one extends the running grace deadline.
        const from =
          current.graceDays > 0
            ? new Date(current.periodEndsAt).getTime()
            : now().getTime()
        const ends = new Date(from + days * dayMs).toISOString()
        const updated = await db.subscriptions.update(
          (q) => q.where({ organizationId }),
          {
            data(draft) {
              draft.graceDays += days
              draft.periodEndsAt = ends
            },
          }
        )
        await record("grace_grant", organizationId, reason, days)
        return (
          (updated && subscriptionRowOf(db, updated)) ?? problem("internal")
        )
      })
    ),

    handle(planVersionPublish, (input) =>
      write(async () => {
        const latest = db.plans
          .findMany((q) => q.where({ id: input.planId }), {
            orderBy: { version: "desc" },
          })
          .at(0)
        if (!latest) return problem("not_found")
        if (latest.version !== input.baseVersion) return refuse("stale_version")
        if (termsOf(latest) === termsOf(input)) return refuse("no_change")
        const personId = auth.get()
        const by = personId
          ? db.people.findFirst((q) => q.where({ id: personId }))
          : undefined
        if (!by) return problem("forbidden")
        // Running subscriptions keep their version; new ones and renewals take this one.
        const next = await db.plans.create({
          id: latest.id,
          version: latest.version + 1,
          name: latest.name,
          limits: input.limits,
          features: input.features,
          priceMonthly: input.priceMonthly,
          priceYearly: input.priceYearly,
        })
        await db.planReleases.create({
          planId: next.id,
          version: next.version,
          publishedAt: now().toISOString(),
          byName: `${by.firstName} ${by.lastName}`,
          note: input.note,
        })
        await record(
          "plan_publish",
          null,
          `${next.name} v${next.version}: ${input.note}`
        )
        return next
      })
    ),
  ]
}
