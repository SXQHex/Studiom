import { parseDate } from "@internationalized/date"
import type {
  Debt,
  MemberCredit,
  PackageTemplate,
  Payment,
  SoldPackage,
} from "@workspace/contracts/commerce"
import {
  debtsList,
  packagesList,
  paymentsList,
} from "@workspace/contracts/commerce"
import {
  exceptionsList,
  type ExceptionEvent,
} from "@workspace/contracts/exception"
import {
  centerPriceSet,
  centerPricesList,
  creditApply,
  memberCreditsList,
  packageChange,
  packageChangePreview,
  debtCorrect,
  packageAdjustCredits,
  packageFreeze,
  packageRefund,
  packageSell,
  packageUnfreeze,
  paymentRecord,
  refundPreview,
} from "@workspace/contracts/finance"
import type { Center } from "@workspace/contracts/organization"
import type { SalesRight } from "@workspace/contracts/person"
import type { Money } from "@workspace/contracts/primitives"

import {
  managerBinding,
  maySellAt,
  overseesOrganization,
  worksAtCenter,
  writtenKinds,
} from "../rules/access"
import { isActive, returnCredit, sessionDay } from "../rules/booking"
import {
  asOf,
  daysBetween,
  deviates,
  owedAfterClosing,
  refundAmounts,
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

/** The signed-in person who may sell and collect at a center. */
interface Seller {
  center: Center
  actorId: string
  bindingId: string
  today: ReturnType<typeof localToday>
}

export function financeHandlers(
  context: MockContext,
  lookups: Lookups,
  write: WriteQueue,
  ids: Ids
) {
  const { db, auth, now, scenario } = context

  /**
   * The signed-in person, if allowed to act: a named sales right (ADR-023), or
   * `manager` for what only the center manager does.
   */
  const seller = (centerId: string, right: SalesRight | "manager") => {
    const center = lookups.centerOf(centerId)
    if (!center) return problem("not_found")
    const actorId = auth.get()
    if (actorId === null) return problem("forbidden")
    const bindings = lookups.bindingsOfPerson(actorId)
    const manager = managerBinding(bindings, centerId)
    const binding =
      right === "manager"
        ? manager
        : maySellAt(bindings, centerId, right)
          ? bindings.find(
              (b) => b.scope === "center" && b.centerId === centerId
            )
          : undefined
    if (!binding) return problem("forbidden")
    const result: Seller = {
      center,
      actorId,
      bindingId: binding.id,
      today: localToday(now(), center.timeZone),
    }
    return result
  }

  /** Money is for the member, the center's Sales and the organization (ADR-021). */
  const seesMoney = (viewerId: string, record: CommerceRecord) => {
    if (record.personId === viewerId) return true
    const bindings = lookups.bindingsOfPerson(viewerId)
    return (
      worksAtCenter(bindings, record.centerId, ["sales"]) ||
      overseesOrganization(bindings, record.organizationId)
    )
  }

  /** A list of money records, cut down to what the viewer may see. */
  const moneyList = (
    op: typeof paymentsList | typeof debtsList | typeof memberCreditsList,
    records: () => readonly (CommerceRecord & object)[]
  ) =>
    respond(op, (filter) => {
      const viewerId = auth.get()
      if (viewerId === null) return problem("forbidden")
      const items =
        scenario() === "empty"
          ? []
          : records().filter(
              (r) => matchesFilter(r, filter) && seesMoney(viewerId, r)
            )
      return { items, total: items.length }
    })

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

  const record = async (
    who: Seller,
    values: Pick<ExceptionEvent, "kind" | "reason"> &
      Pick<ExceptionEvent, "subjectPersonId" | "packageId" | "amount">
  ) => {
    await db.exceptions.create(
      Object.assign(
        {
          id: ids("exc"),
          organizationId: who.center.organizationId,
          centerId: who.center.id,
          actorPersonId: who.actorId,
          actorBindingId: who.bindingId,
          createdAt: now().toISOString(),
        },
        values
      )
    )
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

  const paidFor = (packageId: string) =>
    db.payments
      .findMany((q) => q.where({ packageId }))
      .reduce(
        (sum, p) => sum + (p.kind === "refund" ? -1 : 1) * p.amount.amountMinor,
        0
      )

  const openDebtOf = (packageId: string) =>
    db.debts.findFirst((q) => q.where({ packageId, status: "open" }))

  const refundFacts = (pkg: SoldPackage, who: Seller) => {
    const held = upcomingBookings(pkg.id)
    const reserved = held.filter((h) => h.booking.status === "booked").length
    const paid = paidFor(pkg.id)
    const amounts = refundAmounts({
      price: pkg.price.amountMinor,
      paid,
      creditsTotal: pkg.creditsTotal,
      creditsSpent: Math.max(0, pkg.creditsUsed - reserved),
      startsOn: pkg.startsOn,
      expiresOn: pkg.expiresOn,
      freezeDaysUsed: pkg.freezeDaysUsed,
      frozenUntil: pkg.freeze?.until ?? null,
      today: who.today.toString(),
    })
    return {
      held,
      paid,
      suggested: amounts.suggested,
      debtAfter: owedAfterClosing({
        openDebt: openDebtOf(pkg.id)?.amount.amountMinor ?? 0,
        price: pkg.price.amountMinor,
        paid,
        computed: amounts.debtAfter,
      }),
    }
  }

  /** Follows the template version the package was sold with. */
  const refundable = (pkg: SoldPackage) =>
    templateOf(pkg.templateId, pkg.templateVersion)?.refundable === true

  /** The package and the seller allowed to change it, or the refusal. */
  const forPackage = (packageId: string, right: SalesRight | "manager") => {
    const pkg = packageOf(packageId)
    if (!pkg) return problem("not_found")
    const who = seller(pkg.centerId, right)
    if (who instanceof Response) return who
    if (pkg.status === "closed") return refuse("package_closed")
    return { pkg: asOf(pkg, who.today), who }
  }

  const forDebt = (debtId: string, right: SalesRight | "manager") => {
    const debt = db.debts.findFirst((q) => q.where({ id: debtId }))
    if (!debt) return problem("not_found")
    const who = seller(debt.centerId, right)
    if (who instanceof Response) return who
    if (debt.status !== "open") return refuse("debt_closed")
    const pkg = packageOf(debt.packageId)
    return pkg ? { debt, pkg, who } : problem("internal", "Package missing")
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
    who: Seller,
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

  /** The package to change, the plan of its successor and how the money moves. */
  const changePlan = (input: {
    packageId: string
    templateId: string
    amountMinor?: number | undefined
  }) => {
    const found = forPackage(input.packageId, "sell")
    if (found instanceof Response) return found
    const { pkg, who } = found
    const features = lookups.planOf(pkg.organizationId)?.features
    // "Freezing and package change" is one plan feature (ADR-010).
    if (!features?.includes("freeze")) return refuse("plan_feature")
    if (pkg.expiresOn <= who.today.toString()) return refuse("package_closed")
    if (input.templateId === pkg.templateId) return refuse("same_template")
    const sale = planSale(who.center, input.templateId, input.amountMinor)
    if (sale instanceof Response) return sale
    const facts = refundFacts(pkg, who)
    const applied = Math.min(facts.suggested, sale.price.amountMinor)
    const surplus = facts.suggested - applied
    // Money left over from a refund-free package is the manager's call.
    const needsManager = surplus > 0 && !refundable(pkg)
    return { pkg, who, sale, facts, applied, surplus, needsManager }
  }

  /** Sets the old package's debt to what its use still costs. */
  const settleDebt = async (packageId: string, owed: number) => {
    const open = openDebtOf(packageId)
    if (!open) return null
    return saveDebt(
      Object.assign({}, open, {
        amount: { amountMinor: owed, currency: open.amount.currency },
        status: owed > 0 ? ("open" as const) : ("closed" as const),
      })
    )
  }

  return [
    respond(packagesList, (filter) => {
      const viewerId = auth.get()
      if (viewerId === null) return problem("forbidden")
      const bindings = lookups.bindingsOfPerson(viewerId)
      const items =
        scenario() === "empty"
          ? []
          : db.packages
              .findMany((q) => q.where((r) => matchesFilter(r, filter)))
              .filter(
                (p) =>
                  seesMoney(viewerId, p) ||
                  worksAtCenter(bindings, p.centerId, ["program", "people"])
              )
              .map((p) => {
                const current = asOf(p, todayAt(p.centerId))
                // A price is money: hidden from those who may not see it.
                return seesMoney(viewerId, p)
                  ? current
                  : Object.assign({}, current, {
                      price: { currency: p.price.currency, amountMinor: 0 },
                    })
              })
      return { items, total: items.length }
    }),
    moneyList(paymentsList, () => db.payments.all()),
    moneyList(debtsList, () => db.debts.all()),
    moneyList(memberCreditsList, () => db.memberCredits.all()),

    handle(exceptionsList, ({ organizationId, centerId }) => {
      const viewerId = auth.get()
      if (viewerId === null) return problem("forbidden")
      const bindings = lookups.bindingsOfPerson(viewerId)
      const oversees = overseesOrganization(bindings, organizationId)
      const writes = bindings.some(
        (b) =>
          b.scope === "center" &&
          b.organizationId === organizationId &&
          writtenKinds(b).length > 0
      )
      if (!oversees && !writes) return problem("forbidden")
      const mayRead = (e: ExceptionEvent) =>
        oversees ||
        bindings.some(
          (b) =>
            b.scope === "center" &&
            b.centerId === e.centerId &&
            writtenKinds(b).includes(e.kind)
        )
      const items =
        scenario() === "empty"
          ? []
          : db.exceptions
              .findMany((q) => q.where({ organizationId }), {
                orderBy: { createdAt: "desc" },
              })
              .filter(
                (e) =>
                  (centerId === undefined || e.centerId === centerId) &&
                  mayRead(e)
              )
      return { items, total: items.length }
    }),

    handle(centerPricesList, ({ centerId }) => {
      const center = lookups.centerOf(centerId)
      if (!center) return problem("not_found")
      const viewerId = auth.get()
      const bindings =
        viewerId === null ? [] : lookups.bindingsOfPerson(viewerId)
      if (
        !worksAtCenter(bindings, centerId, ["sales"]) &&
        !overseesOrganization(bindings, center.organizationId)
      ) {
        return problem("forbidden")
      }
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

    handle(centerPriceSet, ({ centerId, templateId, amountMinor, reason }) =>
      write(async () => {
        const who = seller(centerId, "manager")
        if (who instanceof Response) return who
        const template = templateOf(templateId)
        if (!template || !soldHere(who.center, template)) {
          return refuse("template_not_sold_here")
        }
        const { currency } = who.center
        if (template.suggestedPrice.currency !== currency) {
          return refuse("invalid_currency")
        }
        const price: Money = { amountMinor, currency }
        if (deviates(amountMinor, template)) {
          if (reason === undefined) return refuse("reason_required")
          await record(who, {
            kind: "price_deviation",
            reason,
            subjectPersonId: null,
            packageId: null,
            amount: price,
          })
        }
        const stored = db.centerPrices.findFirst((q) =>
          q.where({ centerId, templateId })
        )
        if (stored) {
          await db.centerPrices.update((q) => q.where({ id: stored.id }), {
            data(draft) {
              draft.price = price
            },
          })
        } else {
          await db.centerPrices.create({
            id: ids("prc"),
            centerId,
            templateId,
            price,
          })
        }
        return priceOf(who.center, template)
      })
    ),

    handle(packageSell, (input) =>
      write(async () => {
        const who = seller(input.centerId, "sell")
        if (who instanceof Response) return who
        const { center } = who
        // Taking money with the sale is a collection of its own.
        if (input.payment) {
          const collecting = seller(input.centerId, "collect")
          if (collecting instanceof Response) return collecting
        }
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
        if (exception !== null && input.reason !== undefined) {
          await record(who, {
            kind: exception,
            reason: input.reason,
            subjectPersonId: input.personId,
            packageId: pkg.id,
            amount: price,
          })
        }
        return { package: pkg, payment, debt }
      })
    ),

    handle(packageFreeze, ({ packageId, days }) =>
      write(async () => {
        const found = forPackage(packageId, "sell")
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
        const found = forPackage(packageId, "sell")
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

    handle(packageAdjustCredits, ({ packageId, delta, reason }) =>
      write(async () => {
        const found = forPackage(packageId, "manager")
        if (found instanceof Response) return found
        const { pkg, who } = found
        if (pkg.creditsTotal === null) return refuse("invalid_credits")
        const total = pkg.creditsTotal + delta
        if (total < Math.max(1, pkg.creditsUsed)) {
          return refuse("invalid_credits")
        }
        const spent = pkg.creditsUsed >= total
        const next: SoldPackage = Object.assign({}, pkg, {
          creditsTotal: total,
          status:
            pkg.status === "active" || pkg.status === "used_up"
              ? spent
                ? ("used_up" as const)
                : ("active" as const)
              : pkg.status,
        })
        await record(who, {
          kind: "credit_adjustment",
          reason,
          subjectPersonId: pkg.personId,
          packageId: pkg.id,
          amount: null,
        })
        return savePackage(next)
      })
    ),

    handle(refundPreview, ({ packageId }) => {
      const found = forPackage(packageId, "refund")
      if (found instanceof Response) return found
      const { pkg, who } = found
      if (!refundable(pkg)) return refuse("not_refundable")
      const facts = refundFacts(pkg, who)
      const { currency } = pkg.price
      return {
        paid: { amountMinor: facts.paid, currency },
        suggested: { amountMinor: facts.suggested, currency },
        debtAfter: { amountMinor: facts.debtAfter, currency },
        bookingsToCancel: facts.held.length,
      }
    }),

    handle(packageRefund, ({ packageId, amountMinor, method, reason }) =>
      write(async () => {
        const found = forPackage(packageId, "refund")
        if (found instanceof Response) return found
        const { pkg, who } = found
        if (!refundable(pkg)) return refuse("not_refundable")
        const facts = refundFacts(pkg, who)
        if (amountMinor > facts.paid) return refuse("refund_too_high")
        const { currency } = pkg.price
        const next: SoldPackage = Object.assign({}, pkg, { freeze: null })
        await release(next, facts.held)
        next.status = "closed"
        await savePackage(next)
        const payment =
          amountMinor > 0
            ? await pay(
                next,
                "refund",
                { amountMinor, currency },
                method,
                reason
              )
            : null
        // What was used but not paid stays owed; the rest of the debt goes.
        const debt = await settleDebt(pkg.id, facts.debtAfter)
        await record(who, {
          kind: "refund",
          reason,
          subjectPersonId: pkg.personId,
          packageId: pkg.id,
          amount: { amountMinor, currency },
        })
        return { package: next, payment, debt }
      })
    ),

    handle(packageChangePreview, (input) => {
      const plan = changePlan(input)
      if (plan instanceof Response) return plan
      const { sale, facts, applied, surplus, needsManager } = plan
      const { currency } = sale.price
      return {
        price: sale.price,
        applied: { amountMinor: applied, currency },
        due: { amountMinor: sale.price.amountMinor - applied, currency },
        surplus: { amountMinor: surplus, currency },
        debtAfter: { amountMinor: facts.debtAfter, currency },
        bookingsToCancel: facts.held.length,
        needsManager,
      }
    }),

    handle(packageChange, (input) =>
      write(async () => {
        const plan = changePlan(input)
        if (plan instanceof Response) return plan
        const { pkg, who, sale, facts, applied, surplus, needsManager } = plan
        const forfeit = input.surplus === "forfeit"
        // Only a refund-free package's surplus can be kept by the studio.
        if (forfeit && !needsManager) return refuse("nothing_to_forfeit")
        if (needsManager) {
          const deciding = seller(pkg.centerId, "manager")
          if (deciding instanceof Response) return refuse("manager_decision")
        }
        if (forfeit && input.reason === undefined) {
          return refuse("reason_required")
        }
        if (input.payment) {
          const collecting = seller(pkg.centerId, "collect")
          if (collecting instanceof Response) return collecting
        }
        if (sale.exception !== null && input.reason === undefined) {
          return refuse("reason_required")
        }
        const paid = input.payment?.amountMinor ?? 0
        const due = sale.price.amountMinor - applied
        if (paid > due) return refuse("overpayment")
        const { currency } = sale.price

        const previous: SoldPackage = Object.assign({}, pkg, { freeze: null })
        await release(previous, facts.held)
        previous.status = "closed"
        await savePackage(previous)
        await settleDebt(pkg.id, facts.debtAfter)

        const next = await createPackage(
          who,
          pkg.personId,
          sale.template,
          sale.price,
          who.today.toString()
        )
        // The unused money leaves the old package and pays for the new one.
        const kept = forfeit ? surplus : 0
        const moved = applied + surplus - kept
        if (moved > 0) {
          await pay(
            previous,
            "refund",
            { amountMinor: moved, currency },
            "credit",
            "Paket değişikliği"
          )
        }
        if (applied > 0) {
          await pay(
            next,
            "payment",
            { amountMinor: applied, currency },
            "credit",
            null
          )
        }
        const payment = input.payment
          ? await pay(
              next,
              "payment",
              { amountMinor: paid, currency },
              input.payment.method,
              null
            )
          : null
        const debt = await createDebt(next, due - paid, input.debtDueOn)
        let credit: MemberCredit | null = null
        if (surplus > 0 && !forfeit) {
          credit = {
            id: ids("crd"),
            organizationId: pkg.organizationId,
            centerId: pkg.centerId,
            personId: pkg.personId,
            packageId: pkg.id,
            amount: { amountMinor: surplus, currency },
            createdAt: now().toISOString(),
            status: "open",
          }
          await db.memberCredits.create(credit)
        }
        if (forfeit && input.reason !== undefined) {
          await record(who, {
            kind: "credit_forfeit",
            reason: input.reason,
            subjectPersonId: pkg.personId,
            packageId: pkg.id,
            amount: { amountMinor: surplus, currency },
          })
        }
        if (sale.exception !== null && input.reason !== undefined) {
          await record(who, {
            kind: sale.exception,
            reason: input.reason,
            subjectPersonId: pkg.personId,
            packageId: next.id,
            amount: sale.price,
          })
        }
        return { previous, package: next, payment, debt, credit }
      })
    ),

    handle(creditApply, ({ creditId, debtId, amountMinor }) =>
      write(async () => {
        const credit = db.memberCredits.findFirst((q) =>
          q.where({ id: creditId })
        )
        if (!credit) return problem("not_found")
        const found = forDebt(debtId, "collect")
        if (found instanceof Response) return found
        const { debt, pkg } = found
        if (
          credit.personId !== debt.personId ||
          credit.centerId !== debt.centerId
        ) {
          return refuse("debt_mismatch")
        }
        if (credit.status !== "open") return refuse("credit_spent")
        const fits = Math.min(
          credit.amount.amountMinor,
          debt.amount.amountMinor
        )
        const amount = amountMinor ?? fits
        if (amount > fits) return refuse("overpayment")
        const { currency } = debt.amount
        await pay(
          pkg,
          "payment",
          { amountMinor: amount, currency },
          "credit",
          null
        )
        const owed = debt.amount.amountMinor - amount
        const left = credit.amount.amountMinor - amount
        const nextCredit: MemberCredit = Object.assign({}, credit, {
          amount: { amountMinor: left, currency },
          status: left > 0 ? ("open" as const) : ("closed" as const),
        })
        await db.memberCredits.update((q) => q.where({ id: creditId }), {
          data(draft) {
            Object.assign(draft, nextCredit)
          },
        })
        return {
          credit: nextCredit,
          debt: await saveDebt(
            Object.assign({}, debt, {
              amount: { amountMinor: owed, currency },
              status: owed > 0 ? ("open" as const) : ("closed" as const),
            })
          ),
        }
      })
    ),

    handle(paymentRecord, ({ debtId, amountMinor, method }) =>
      write(async () => {
        const found = forDebt(debtId, "collect")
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

    handle(debtCorrect, ({ debtId, amountMinor, reason }) =>
      write(async () => {
        const found = forDebt(debtId, "manager")
        if (found instanceof Response) return found
        const { debt, who } = found
        const amount = { amountMinor, currency: debt.amount.currency }
        await record(who, {
          kind: "debt_correction",
          reason,
          subjectPersonId: debt.personId,
          packageId: debt.packageId,
          amount,
        })
        return saveDebt(
          Object.assign({}, debt, {
            amount,
            status: amountMinor > 0 ? ("open" as const) : ("closed" as const),
          })
        )
      })
    ),
  ]
}
