import { fromDate, toCalendarDate } from "@internationalized/date"
import { limitKeys } from "@workspace/contracts/plan"
import { describe, expect, test } from "vitest"

import { createDb } from "../store"
import { organizationUsage } from "../usage"
import { generateDataset, type Dataset } from "./generate"
import { studio, studioDuplicates } from "./target/studio"

// The seed follows "now" (ADR-007), so the checks run around several instants,
// including both daylight saving changes and the target's own "now" (4 Kasım 14:20).
const instants = [
  new Date(),
  new Date("2026-03-29T00:30:00Z"),
  new Date("2026-10-25T00:30:00Z"),
  new Date("2026-11-28T15:00:00Z"),
  new Date("2026-11-04T11:20:00Z"),
]

const byId = <T extends { id: string }>(items: readonly T[]) =>
  new Map(items.map((item) => [item.id, item]))

describe.each(instants)("dataset around %s", (now) => {
  const data: Dataset = generateDataset({ now })
  const nowIso = now.toISOString()
  const awaitingIso = new Date(now.getTime() - 3 * 60 * 60_000).toISOString()
  const centers = byId(data.centers)
  const sessions = byId(data.sessions)
  const templates = byId(data.packageTemplates)
  const packages = byId(data.packages)

  const activeMembers = (organizationId: string) =>
    data.bindings.filter(
      (b) =>
        b.scope === "member" &&
        b.status === "active" &&
        b.organizationId === organizationId
    )

  test("active students: Starter 97, Pro 150, the studio as many as the target", () => {
    expect(activeMembers("org_starter")).toHaveLength(97)
    expect(activeMembers("org_pro")).toHaveLength(150)
    for (const center of studio.centers) {
      const home = activeMembers("org_business").filter(
        (b) => b.scope === "member" && b.homeCenterId === center.id
      )
      // The records a manager entered twice (Kişileri birleştir) are members too.
      const twice = studioDuplicates.filter((d) =>
        center.members.some((m) => `${m.person.id}_2` === d.person.id)
      )
      expect(home).toHaveLength(
        center.members.length + center.generatedMembers + twice.length
      )
    }
  })

  test("the studio's centers and rooms are the target's, in its order", () => {
    const own = data.centers.filter((c) => c.organizationId === "org_business")
    expect(own.map((c) => c.name)).toEqual(studio.centers.map((c) => c.name))
    for (const center of studio.centers) {
      expect(
        data.rooms
          .filter((r) => r.centerId === center.id)
          .map((r) => [r.name, r.capacity])
      ).toEqual(center.rooms.map((r) => [r.name, r.capacity]))
    }
  })

  test("the target's members hold the rights the target shows", () => {
    for (const center of studio.centers) {
      for (const member of center.members) {
        const pkg = data.packages.find((p) => p.personId === member.person.id)
        expect(pkg?.templateId).toBe(member.templateId)
        if (member.creditsUsed !== null)
          expect(pkg?.creditsUsed).toBe(member.creditsUsed)
        expect(pkg?.status === "active").toBe(member.active)
        const debt = data.debts.find((d) => d.packageId === pkg?.id)
        expect(debt?.amount.amountMinor ?? 0).toBe(member.debt * 100)
      }
    }
  })

  test("the studio's instructors are the target's active ones", () => {
    for (const center of studio.centers) {
      const own = data.bindings
        .filter(
          (b) =>
            b.scope === "instructor" &&
            b.centerId === center.id &&
            b.role === "instructor"
        )
        .map((b) => b.personId)
      expect(own).toEqual(
        center.instructors.filter((i) => i.active).map((i) => i.person.id)
      )
    }
  })

  test("one person holds platform, owner, center manager and instructor bindings", () => {
    const scopes = data.bindings
      .filter((b) => b.personId === "per_deniz")
      .map((b) => b.scope)
      .toSorted()
    expect(scopes).toEqual(["center", "instructor", "organization", "platform"])
  })

  test("every reference points to an existing record", () => {
    const people = byId(data.people)
    const orgs = byId(data.organizations)
    const rooms = byId(data.rooms)
    const disciplines = byId(data.disciplines)
    for (const b of data.bindings) {
      expect(people.has(b.personId)).toBe(true)
      if (b.scope !== "platform") expect(orgs.has(b.organizationId)).toBe(true)
    }
    for (const s of data.sessions) {
      const room = rooms.get(s.roomId)
      expect(room?.centerId).toBe(s.centerId)
      const org = centers.get(s.centerId)?.organizationId
      expect(disciplines.get(s.disciplineId)?.organizationId).toBe(org)
    }
    for (const b of data.bookings) {
      expect(sessions.has(b.sessionId)).toBe(true)
      expect(people.has(b.personId)).toBe(true)
      if (b.packageId !== null) {
        expect(packages.get(b.packageId)?.personId).toBe(b.personId)
      }
    }
    for (const l of data.leads) {
      expect(people.get(l.personId)?.accountStatus).toBe("none")
    }
  })

  test("usage stays within every plan limit", async () => {
    const db = await createDb(data)
    for (const org of data.organizations) {
      const plan = data.plans.find((p) => p.id === org.planId)
      const usage = organizationUsage(db, org.id)
      for (const key of limitKeys) {
        const limit = plan?.limits[key]
        if (limit?.kind === "limited") {
          expect(usage[key]).toBeLessThanOrEqual(limit.max)
        }
      }
    }
    expect(organizationUsage(db, "org_starter").activeStudents).toBe(97)
  })

  test("sessions never take more bookings than capacity", () => {
    const counts = new Map<string, number>()
    for (const b of data.bookings) {
      if (b.status === "cancelled" || b.status === "waitlisted") continue
      counts.set(b.sessionId, (counts.get(b.sessionId) ?? 0) + 1)
    }
    for (const [sessionId, count] of counts) {
      expect(count).toBeLessThanOrEqual(sessions.get(sessionId)?.capacity ?? 0)
    }
  })

  test("booked roles stay within each role's places", () => {
    for (const session of data.sessions) {
      const quota = session.options.roleCapacity
      if (!quota) continue
      for (const role of ["leader", "follower"] as const) {
        const taken = data.bookings.filter(
          (b) =>
            b.sessionId === session.id &&
            b.role === role &&
            !b.isMakeup &&
            b.status !== "cancelled" &&
            b.status !== "waitlisted"
        )
        expect(taken.length).toBeLessThanOrEqual(quota[role])
      }
    }
  })

  test("every seeded discount is on record and frozen packages say until when", () => {
    for (const pkg of data.packages) {
      const template = templates.get(pkg.templateId)
      if (!template) throw new Error("dangling package")
      if (pkg.price.amountMinor < template.suggestedPrice.amountMinor) {
        expect(data.exceptions.some((e) => e.packageId === pkg.id)).toBe(true)
      }
      expect(pkg.status === "frozen").toBe(pkg.freeze !== null)
    }
    expect(data.packages.some((p) => p.status === "frozen")).toBe(true)
  })

  test("past sessions have attendance with its taker, future ones none", () => {
    for (const b of data.bookings) {
      const session = sessions.get(b.sessionId)
      if (!session) continue
      if (b.status === "attended" || b.status === "no_show") {
        expect(session.endsAt <= nowIso).toBe(true)
        expect(b.attendanceTakenBy).not.toBeNull()
      }
      // A session that ended in the last three hours still waits for its attendance.
      if (b.status === "booked") expect(session.endsAt > awaitingIso).toBe(true)
    }
  })

  test("credits used equal the bookings drawn from each package", () => {
    const drawn = new Map<string, number>()
    for (const b of data.bookings) {
      if (b.packageId === null) continue
      if (b.status === "cancelled" || b.status === "waitlisted") continue
      drawn.set(b.packageId, (drawn.get(b.packageId) ?? 0) + 1)
    }
    // A target member's spent lessons include ones before the seed's window.
    const named = new Set([
      ...studio.centers.flatMap((c) => c.members.map((m) => m.person.id)),
      ...studioDuplicates.map((d) => d.person.id),
    ])
    for (const pkg of data.packages) {
      if (named.has(pkg.personId)) {
        expect(drawn.get(pkg.id) ?? 0).toBeLessThanOrEqual(pkg.creditsUsed)
      } else {
        expect(pkg.creditsUsed).toBe(drawn.get(pkg.id) ?? 0)
      }
      if (pkg.creditsTotal !== null) {
        expect(pkg.creditsUsed).toBeLessThanOrEqual(pkg.creditsTotal)
      }
    }
  })

  test("bookings fall inside the package's validity and disciplines", () => {
    for (const b of data.bookings) {
      if (b.packageId === null) continue
      const pkg = packages.get(b.packageId)
      const session = sessions.get(b.sessionId)
      const center = session && centers.get(session.centerId)
      if (!pkg || !session || !center) throw new Error("dangling booking")
      const day = toCalendarDate(
        fromDate(new Date(session.startsAt), center.timeZone)
      ).toString()
      expect(day >= pkg.startsOn && day < pkg.expiresOn).toBe(true)
      expect(templates.get(pkg.templateId)?.disciplineIds).toContain(
        session.disciplineId
      )
    }
  })

  test("debt equals price minus payments, in the package currency", () => {
    for (const pkg of data.packages) {
      const paid = data.payments
        .filter((p) => p.packageId === pkg.id)
        .reduce(
          (sum, p) =>
            sum + (p.kind === "refund" ? -1 : 1) * p.amount.amountMinor,
          0
        )
      const debt = data.debts.find((d) => d.packageId === pkg.id)
      expect(paid + (debt?.amount.amountMinor ?? 0)).toBe(pkg.price.amountMinor)
      expect(debt?.amount.currency ?? pkg.price.currency).toBe(
        centers.get(pkg.centerId)?.currency
      )
    }
  })

  test("the first center's weekly classes are the target's", () => {
    const [first] = studio.centers
    if (!first) throw new Error("no studio center")
    const clock = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Istanbul",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
    })
    const seen = new Set(
      data.sessions
        .filter((s) => s.centerId === first.id)
        .map((s) => clock.format(new Date(s.startsAt)))
    )
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    const day = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Istanbul",
      weekday: "short",
    })
    // The private lessons of accepted requests (target `talepler`) are on it too.
    const lessons = first.requests
      .filter((r) => r.status === "accepted")
      .map((r) => {
        const date = new Date(now.getTime() + r.dayOffset * 86_400_000)
        return `${day.format(date)} ${r.time}`
      })
    const expected = new Set([
      ...first.schedule.map((slot) => `${days[slot.weekday - 1]} ${slot.time}`),
      ...lessons,
    ])
    expect(seen).toEqual(expected)
  })

  test("there is something to show today and soon", () => {
    expect(
      data.packages.some((p) => {
        const center = centers.get(p.centerId)
        if (!center) return false
        const today = toCalendarDate(fromDate(now, center.timeZone))
        return p.expiresOn === today.add({ days: 3 }).toString()
      })
    ).toBe(true)
    expect(data.sessions.some((s) => s.status === "cancelled")).toBe(true)
    expect(data.bookings.some((b) => b.status === "waitlisted")).toBe(true)
  })
})

test("the same seed and instant give the same dataset", () => {
  const now = new Date("2026-11-28T15:00:00Z")
  expect(generateDataset({ now })).toEqual(generateDataset({ now }))
})
