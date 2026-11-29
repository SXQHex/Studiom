import { capabilitiesGet } from "@workspace/contracts/plan"
import {
  peopleList,
  sessionCurrent,
  signInAs,
} from "@workspace/contracts/person"
import {
  organizationCreate,
  subscriptionPlanChange,
  subscriptionsList,
  subscriptionTrialExtend,
  tenantGet,
  tenantNoteAdd,
  tenantsList,
} from "@workspace/contracts/platform"
import { sessionsList } from "@workspace/contracts/schedule"
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest"

import { createMockServer } from "./node"

const origin = "http://studiom.test"
const { server, db, setScenario, signIn } = await createMockServer()

beforeAll(() => server.listen({ onUnhandledFrame: "error" }))
afterAll(() => server.close())
beforeEach(() => {
  setScenario(null)
  signIn(null)
})

const call = (op: { path: string }, body: unknown = {}) =>
  fetch(`${origin}${op.path}`, { method: "POST", body: JSON.stringify(body) })

test("signing in as a sample person returns their bindings", async () => {
  expect(await (await call(sessionCurrent)).json()).toBeNull()
  const response = await call(signInAs, { personId: "per_deniz" })
  const session = signInAs.response.parse(await response.json())
  expect(session.bindings).toHaveLength(4)
  expect(
    sessionCurrent.response.parse(await (await call(sessionCurrent)).json())
      ?.person.id
  ).toBe("per_deniz")
})

test("capabilities carry the plan and the usage", async () => {
  const body = capabilitiesGet.response.parse(
    await (
      await call(capabilitiesGet, { organizationId: "org_starter" })
    ).json()
  )
  expect(body.plan.id).toBe("starter")
  expect(body.usage.activeStudents).toBe(97)
})

test("lists are paged and include pending invitations", async () => {
  const body = peopleList.response.parse(
    await (
      await call(peopleList, {
        organizationId: "org_pro",
        scope: "member",
        pageSize: 20,
      })
    ).json()
  )
  expect(body.items).toHaveLength(20)
  // 150 active students plus two open invitations.
  expect(body.total).toBe(152)
})

test("an invalid request is answered with 400", async () => {
  const response = await call(sessionsList, { from: "yesterday" })
  expect(response.status).toBe(400)
  expect(await response.json()).toMatchObject({ code: "invalid" })
})

test.each([
  ["error", 500, "internal"],
  ["forbidden", 403, "forbidden"],
] as const)("the %s scenario answers %i", async (name, status, code) => {
  setScenario(name)
  const response = await call(peopleList, { organizationId: "org_pro" })
  expect(response.status).toBe(status)
  expect(await response.json()).toEqual({ code })
  // The shell still loads: session and capabilities are exempt.
  expect(
    (await call(capabilitiesGet, { organizationId: "org_pro" })).status
  ).toBe(200)
})

test("the empty scenario empties lists", async () => {
  setScenario("empty")
  const body = peopleList.response.parse(
    await (await call(peopleList, { organizationId: "org_pro" })).json()
  )
  expect(body).toEqual({ items: [], total: 0 })
})

test("the slow scenario delays the answer", async () => {
  setScenario("slow")
  const started = Date.now()
  const response = await call(peopleList, { organizationId: "org_pro" })
  expect(response.status).toBe(200)
  expect(Date.now() - started).toBeGreaterThanOrEqual(2_000)
})

async function sessionIdsBetween(from: string, to: string) {
  const response = await call(sessionsList, {
    centerId: "ctr_pro_kadikoy",
    from,
    to,
  })
  const body = sessionsList.response.parse(await response.json())
  return body.items.map((s) => s.id)
}

// The contract accepts both precisions; the seed stores milliseconds.
test.each([
  ["with milliseconds", (utc: string) => utc],
  ["without milliseconds", (utc: string) => utc.replace(".000Z", "Z")],
])("the session window is half-open for bounds %s", async (_, write) => {
  const [first] = db.sessions.findMany(
    (q) => q.where({ centerId: "ctr_pro_kadikoy" }),
    { orderBy: { startsAt: "asc" } }
  )
  if (!first) throw new Error("no seeded session")
  const start = write(first.startsAt)
  const minute = (offset: number) =>
    write(new Date(Date.parse(first.startsAt) + offset * 60_000).toISOString())
  expect(await sessionIdsBetween(start, minute(1))).toContain(first.id)
  expect(await sessionIdsBetween(minute(-1), start)).not.toContain(first.id)
})

test("tenants carry plan, owner and usage; status and search narrow them", async () => {
  const all = tenantsList.response.parse(await (await call(tenantsList)).json())
  expect(all.total).toBe(5)
  const starter = all.items.find((t) => t.organization.id === "org_starter")
  expect(starter).toMatchObject({
    planName: "Starter",
    owner: { name: "Ayşe Demir" },
    usage: { activeStudents: 97 },
  })
  const trials = tenantsList.response.parse(
    await (await call(tenantsList, { status: "trial" })).json()
  )
  expect(trials.items.map((t) => t.organization.id)).toEqual(["org_trial"])
  const found = tenantsList.response.parse(
    await (await call(tenantsList, { query: "ritim" })).json()
  )
  expect(found.items.map((t) => t.organization.id)).toEqual(["org_pro"])
})

test("a tenant opens with its centers and notes; a note is added by the signed-in person", async () => {
  const detail = tenantGet.response.parse(
    await (await call(tenantGet, { organizationId: "org_business" })).json()
  )
  expect(detail.centers).toHaveLength(3)
  expect(detail.centers.reduce((sum, c) => sum + c.activeMembers, 0)).toBe(
    detail.tenant.usage.activeStudents
  )
  expect(detail.notes[0]?.authorName).toBe("Deniz Aydın")

  signIn("per_selin")
  const added = tenantNoteAdd.response.parse(
    await (
      await call(tenantNoteAdd, {
        organizationId: "org_business",
        body: "Yeni merkez için sözleşme gönderildi.",
      })
    ).json()
  )
  expect(added.authorName).toBe("Selin Koç")
  const again = tenantGet.response.parse(
    await (await call(tenantGet, { organizationId: "org_business" })).json()
  )
  expect(again.notes[0]?.id).toBe(added.id)
  expect((await call(tenantGet, { organizationId: "org_none" })).status).toBe(
    404
  )
})

test("the platform opens an organization and invites its owner", async () => {
  const input = {
    name: "Kuzey Barre",
    slug: "kuzey-barre",
    planId: "pro",
    start: "trial",
    owner: { firstName: "Derya", lastName: "Uçar", email: "derya@example.com" },
  }
  const tenant = organizationCreate.response.parse(
    await (await call(organizationCreate, input)).json()
  )
  expect(tenant).toMatchObject({
    organization: { status: "trial", setupCompleted: false },
    owner: { name: "Derya Uçar", status: "invited" },
    activeCenters: 0,
  })
  expect(tenant.organization.trialEndsAt).not.toBeNull()
  const again = await call(organizationCreate, input)
  expect(again.status).toBe(409)
  expect(await again.json()).toMatchObject({ reason: "slug_taken" })
})

test("subscriptions follow plan changes and trial extensions", async () => {
  const all = subscriptionsList.response.parse(
    await (await call(subscriptionsList)).json()
  )
  // One subscription per organization, those created by earlier tests included.
  expect(all.total).toBe(db.organizations.all().length)
  const pro = all.items.find((r) => r.subscription.organizationId === "org_pro")
  expect(pro).toMatchObject({
    planName: "Pro",
    subscription: {
      cycle: "yearly",
      price: { amountMinor: 10_000_000 },
    },
  })

  const changed = subscriptionPlanChange.response.parse(
    await (
      await call(subscriptionPlanChange, {
        organizationId: "org_starter",
        planId: "pro",
        cycle: "monthly",
      })
    ).json()
  )
  expect(changed).toMatchObject({
    planName: "Pro",
    subscription: { price: { amountMinor: 1_000_000 } },
  })
  const same = await call(subscriptionPlanChange, {
    organizationId: "org_starter",
    planId: "pro",
    cycle: "monthly",
  })
  expect(await same.json()).toMatchObject({ reason: "same_plan" })

  const trial = all.items.find((r) => r.subscription.status === "trialing")
  const extended = subscriptionTrialExtend.response.parse(
    await (
      await call(subscriptionTrialExtend, {
        organizationId: "org_trial",
        days: 7,
      })
    ).json()
  )
  expect(
    Date.parse(extended.subscription.periodEndsAt) -
      Date.parse(trial?.subscription.periodEndsAt ?? "")
  ).toBe(7 * 86_400_000)
  const notTrial = await call(subscriptionTrialExtend, {
    organizationId: "org_pro",
    days: 7,
  })
  expect(await notTrial.json()).toMatchObject({ reason: "not_trialing" })
})
