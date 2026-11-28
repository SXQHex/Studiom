import { parseDate } from "@internationalized/date"
import {
  debtsList,
  packagesList,
  paymentsList,
  type Debt,
  type PackageTemplate,
  type Payment,
  type SoldPackage,
} from "@workspace/contracts/commerce"
import { exceptionsList } from "@workspace/contracts/exception"
import {
  centerPricesList,
  packageFreeze,
  packageSell,
  packageUnfreeze,
  paymentRecord,
} from "@workspace/contracts/finance"
import type { Center } from "@workspace/contracts/organization"
import type { Money } from "@workspace/contracts/primitives"

import { isActive, returnCredit, sessionDay } from "../rules/booking"
import {
  asOf,
  daysBetween,
  deviates,
  saleException,
  statusByCredits,
} from "../rules/finance"
import { isUpcoming } from "../rules/schedule"
import { localToday } from "../seed/clock"
import type { Lookups } from "./lookups"
import {
  handle,
  problem,
  refuse,
  respond,
  type Ids,
  type MockContext,
  type WriteQueue,
} from "./respond"

interface CommerceRecord {
  organizationId: string
  centerId: string
  personId: string
}

/** Omitted filter fields match everything. */
function matchesFilter(
  record: CommerceRecord,
  filter: Partial<Record<keyof CommerceRecord, string | undefined>>
) {
  return (
    (filter.organizationId === undefined ||
      record.organizationId === filter.organizationId) &&
    (filter.centerId === undefined || record.centerId === filter.centerId) &&
    (filter.personId === undefined || record.personId === filter.personId)
  )
}

function soldHere(center: Center, template: PackageTemplate | undefined) {
  return (
    template !== undefined &&
    template.status === "active" &&
    template.organizationId === center.organizationId &&
    template.centerIds.includes(center.id)
  )
}

/** The center an action happens at, with its local date. */
interface AtCenter {
  center: Center
  today: ReturnType<typeof localToday>
}

export function financeHandlers(
  context: MockContext,
  lookups: Lookups,
  write: WriteQueue,
  ids: Ids
) {
  const { db, now, scenario } = context

  const atCenter = (centerId: string) => {
    const center = lookups.centerOf(centerId)
    if (!center) return problem("not_found")
    const result: AtCenter = {
      center,
      today: localToday(now(), center.timeZone),
    }
    return result
  }

  /** A list the `empty` scenario empties. */
  const listed = <Item>(items: () => Item[]) => {
    const all = scenario() === "empty" ? [] : items()
    return { items: all, total: all.length }
  }

  const todayAt = (centerId: string) => {
    const center = lookups.centerOf(centerId)
    return localToday(now(), center?.timeZone ?? "UTC")
  }

  const packageOf = (packageId: string) =>
    db.packages.findFirst((q) => q.where({ id: packageId }))

  const savePackage = async (next: SoldPackage) => {
    await db.packages.update((q) => q.where({ id: next.id }), {
      data(draft) {
        Object.assign(draft, next)
      },
    })
    return next
  }

  const saveDebt = async (next: Debt) => {
    await db.debts.update((q) => q.where({ id: next.id }), {
      data(draft) {
        Object.assign(draft, next)
      },
    })
    return next
  }

  const pay = async (
    pkg: SoldPackage,
    kind: Payment["kind"],
    amount: Money,
    method: Payment["method"],
    reason: string | null
  ) => {
    const payment: Payment = {
      id: ids("pay"),
      organizationId: pkg.organizationId,
      centerId: pkg.centerId,
      personId: pkg.personId,
      packageId: pkg.id,
      kind,
      method,
      amount,
      paidAt: now().toISOString(),
      reason,
    }
    await db.payments.create(payment)
    return payment
  }

  const templateOf = (templateId: string, version?: number) =>
    db.packageTemplates
      .findMany((q) => q.where({ id: templateId }))
      .filter((t) => version === undefined || t.version === version)
      .toSorted((a, b) => b.version - a.version)
      .at(0)

  const priceOf = (center: Center, template: PackageTemplate) => {
    const stored = db.centerPrices.findFirst((q) =>
      q.where({ centerId: center.id, templateId: template.id })
    )
    const price = stored?.price ?? template.suggestedPrice
    return {
      template,
      price,
      custom: stored !== undefined,
      deviates: deviates(price.amountMinor, template),
    }
  }

  /** Bookings a package still holds for sessions that have not started. */
  const upcomingBookings = (packageId: string) =>
    db.bookings
      .findMany((q) => q.where({ packageId }))
      .filter(isActive)
      .flatMap((booking) => {
        const session = lookups.sessionById(booking.sessionId)
        return session && isUpcoming(session, now())
          ? [{ booking, session }]
          : []
      })

  /** Cancels bookings and returns their credits to the package. */
  const release = async (
    pkg: SoldPackage,
    held: ReturnType<typeof upcomingBookings>
  ) => {
    for (const { booking } of held) {
      if (booking.status !== "waitlisted") returnCredit(pkg)
    }
    await Promise.all(
      held.map(({ booking }) =>
        db.bookings.update((q) => q.where({ id: booking.id }), {
          data(draft) {
            draft.status = "cancelled"
          },
        })
      )
    )
  }

  /** Template, price and exception of a sale, or why it cannot happen. */
  const planSale = (
    center: Center,
    templateId: string,
    amountMinor: number | undefined
  ) => {
    const template = templateOf(templateId)
    if (!template || !soldHere(center, template)) {
      return refuse("template_not_sold_here")
    }
    const list = priceOf(center, template).price
    if (list.currency !== center.currency) return refuse("invalid_currency")
    const price: Money = {
      amountMinor: amountMinor ?? list.amountMinor,
      currency: list.currency,
    }
    const exception = saleException(price.amountMinor, list.amountMinor)
    // Discounts belong to the advanced CRM of Pro and above (ADR-010).
    if (
      exception === "discount" &&
      !lookups.planOf(center.organizationId)?.features.includes("advancedCrm")
    ) {
      return refuse("plan_feature")
    }
    return { template, price, exception }
  }

  const createPackage = async (
    who: AtCenter,
    personId: string,
    template: PackageTemplate,
    price: Money,
    startsOn: string
  ) => {
    const today = who.today.toString()
    const start = who.today.add({ days: daysBetween(today, startsOn) })
    const pkg: SoldPackage = {
      id: ids("pkg"),
      organizationId: who.center.organizationId,
      centerId: who.center.id,
      personId,
      templateId: template.id,
      templateVersion: template.version,
      soldAt: now().toISOString(),
      startsOn,
      expiresOn: start.add({ days: template.validityDays }).toString(),
      creditsTotal:
        template.credits.kind === "limited" ? template.credits.count : null,
      creditsUsed: 0,
      makeupsUsed: 0,
      price,
      freezeDaysUsed: 0,
      freeze: null,
      status: "active",
    }
    await db.packages.create(pkg)
    return pkg
  }

  /** The unpaid part of a new package, due 14 days after its start by default. */
  const createDebt = async (
    pkg: SoldPackage,
    amountMinor: number,
    dueOn: string | undefined
  ) => {
    if (amountMinor <= 0) return null
    const debt: Debt = {
      id: ids("debt"),
      organizationId: pkg.organizationId,
      centerId: pkg.centerId,
      personId: pkg.personId,
      packageId: pkg.id,
      amount: { amountMinor, currency: pkg.price.currency },
      dueOn: dueOn ?? parseDate(pkg.startsOn).add({ days: 14 }).toString(),
      status: "open",
    }
    await db.debts.create(debt)
    return debt
  }

  /** The package and its center, or the refusal. */
  const forPackage = (packageId: string) => {
    const pkg = packageOf(packageId)
    if (!pkg) return problem("not_found")
    const who = atCenter(pkg.centerId)
    if (who instanceof Response) return who
    if (pkg.status === "closed") return refuse("package_closed")
    return { pkg: asOf(pkg, who.today), who }
  }

  const forDebt = (debtId: string) => {
    const debt = db.debts.findFirst((q) => q.where({ id: debtId }))
    if (!debt) return problem("not_found")
    if (debt.status !== "open") return refuse("debt_closed")
    const pkg = packageOf(debt.packageId)
    return pkg ? { debt, pkg } : problem("internal", "Package missing")
  }

  return [
    respond(packagesList, (filter) =>
      listed(() =>
        db.packages
          .findMany((q) => q.where((r) => matchesFilter(r, filter)))
          .map((p) => asOf(p, todayAt(p.centerId)))
      )
    ),
    respond(paymentsList, (filter) =>
      listed(() =>
        db.payments.findMany((q) => q.where((r) => matchesFilter(r, filter)))
      )
    ),
    respond(debtsList, (filter) =>
      listed(() =>
        db.debts.findMany((q) => q.where((r) => matchesFilter(r, filter)))
      )
    ),
    handle(exceptionsList, ({ organizationId, centerId }) =>
      listed(() =>
        db.exceptions
          .findMany((q) => q.where({ organizationId }), {
            orderBy: { createdAt: "desc" },
          })
          .filter((e) => centerId === undefined || e.centerId === centerId)
      )
    ),

    handle(centerPricesList, ({ centerId }) => {
      const center = lookups.centerOf(centerId)
      if (!center) return problem("not_found")
      const items =
        scenario() === "empty"
          ? []
          : db.packageTemplates
              .findMany((q) =>
                q.where({ organizationId: center.organizationId })
              )
              .filter((t) => soldHere(center, t))
              .map((t) => priceOf(center, t))
      return { items, total: items.length }
    }),

    handle(packageSell, (input) =>
      write(async () => {
        const who = atCenter(input.centerId)
        if (who instanceof Response) return who
        const { center } = who
        const { organizationId } = center
        const member = db.bindings
          .findMany((q) => q.where({ personId: input.personId }))
          .some(
            (b) => b.scope === "member" && b.organizationId === organizationId
          )
        if (!member) return refuse("not_a_member")
        const sale = planSale(center, input.templateId, input.amountMinor)
        if (sale instanceof Response) return sale
        const { template, price, exception } = sale
        if (exception !== null && input.reason === undefined) {
          return refuse("reason_required")
        }
        const paid = input.payment?.amountMinor ?? 0
        if (paid > price.amountMinor) return refuse("overpayment")

        let renewed: SoldPackage | undefined
        if (input.renewsPackageId !== undefined) {
          renewed = packageOf(input.renewsPackageId)
          if (
            renewed?.personId !== input.personId ||
            renewed.centerId !== center.id
          ) {
            return problem("not_found")
          }
        }
        const today = who.today.toString()
        // A renewal continues where the old package ends.
        const follows =
          renewed && renewed.status !== "closed" && renewed.expiresOn > today
            ? renewed.expiresOn
            : today
        const startsOn = input.startsOn ?? follows
        if (startsOn < today) return refuse("in_past")
        const pkg = await createPackage(
          who,
          input.personId,
          template,
          price,
          startsOn
        )
        const payment = input.payment
          ? await pay(
              pkg,
              "payment",
              { amountMinor: paid, currency: price.currency },
              input.payment.method,
              null
            )
          : null
        const debt = await createDebt(
          pkg,
          price.amountMinor - paid,
          input.debtDueOn
        )
        return { package: pkg, payment, debt }
      })
    ),

    handle(packageFreeze, ({ packageId, days }) =>
      write(async () => {
        const found = forPackage(packageId)
        if (found instanceof Response) return found
        const { pkg, who } = found
        const features = lookups.planOf(pkg.organizationId)?.features
        if (!features?.includes("freeze")) return refuse("plan_feature")
        const template = templateOf(pkg.templateId, pkg.templateVersion)
        if (!template || template.freezeDays === 0) {
          return refuse("freeze_not_offered")
        }
        if (pkg.status === "frozen") return refuse("already_frozen")
        const today = who.today.toString()
        if (pkg.status === "expired" || pkg.expiresOn <= today) {
          return refuse("package_closed")
        }
        if (pkg.freezeDaysUsed + days > template.freezeDays) {
          return refuse("freeze_limit")
        }
        const until = who.today.add({ days }).toString()
        const next: SoldPackage = Object.assign({}, pkg, {
          status: "frozen" as const,
          freeze: { from: today, until },
          freezeDaysUsed: pkg.freezeDaysUsed + days,
          expiresOn: who.today
            .add({ days: daysBetween(today, pkg.expiresOn) + days })
            .toString(),
        })
        // Bookings inside the freeze are cancelled and their credits returned.
        const held = upcomingBookings(pkg.id).filter(({ session }) => {
          const day = sessionDay(session.startsAt, who.center.timeZone)
          return day >= today && day < until
        })
        await release(next, held)
        // Credits coming back must not lift the freeze.
        next.status = "frozen"
        await savePackage(next)
        return { package: next, cancelledBookings: held.length }
      })
    ),

    handle(packageUnfreeze, ({ packageId }) =>
      write(async () => {
        const found = forPackage(packageId)
        if (found instanceof Response) return found
        const { pkg, who } = found
        if (pkg.status !== "frozen" || pkg.freeze === null) {
          return refuse("not_frozen")
        }
        const today = who.today.toString()
        const unused = daysBetween(today, pkg.freeze.until)
        return savePackage(
          Object.assign({}, pkg, {
            status: statusByCredits(pkg),
            freeze: null,
            freezeDaysUsed: Math.max(0, pkg.freezeDaysUsed - unused),
            expiresOn: who.today
              .add({ days: daysBetween(today, pkg.expiresOn) - unused })
              .toString(),
          })
        )
      })
    ),

    handle(paymentRecord, ({ debtId, amountMinor, method }) =>
      write(async () => {
        const found = forDebt(debtId)
        if (found instanceof Response) return found
        const { debt, pkg } = found
        const left = debt.amount.amountMinor - amountMinor
        if (left < 0) return refuse("overpayment")
        const { currency } = debt.amount
        const payment = await pay(
          pkg,
          "payment",
          { amountMinor, currency },
          method,
          null
        )
        const next = await saveDebt(
          Object.assign({}, debt, {
            amount: { amountMinor: left, currency },
            status: left > 0 ? ("open" as const) : ("closed" as const),
          })
        )
        return { payment, debt: next }
      })
    ),
  ]
}
