import { capabilitiesGet, plansList } from "@workspace/contracts/plan"
import {
  peopleList,
  sessionCurrent,
  signInAs,
} from "@workspace/contracts/person"
import {
  supportSessionCurrent,
  supportSessionElevate,
  supportSessionEnd,
  supportSessionsList,
  supportSessionStart,
  supportTicketsList,
  announcementDelete,
  announcementPublish,
  announcementSave,
  announcementsList,
  organizationCreate,
  platformAuditList,
  platformSettingsGet,
  platformSettingsSave,
  platformMemberInvite,
  platformMemberRemove,
  platformMemberRoleChange,
  platformTeamList,
  planReleasesList,
  planVersionPublish,
  organizationResume,
  organizationSuspend,
  ownerInviteResend,
  setupRequestsList,
  subscriptionGraceGrant,
  subscriptionPlanChange,
  subscriptionsList,
  subscriptionTrialExtend,
  tenantGet,
  tenantNoteAdd,
  tenantsList,
} from "@workspace/contracts/platform"
import { peopleInvite } from "@workspace/contracts/profile"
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

test("a queued setup request becomes an organization and leaves the queue", async () => {
  const queue = setupRequestsList.response.parse(
    await (await call(setupRequestsList)).json()
  )
  const [first] = queue.items
  if (!first) throw new Error("no seeded setup request")
  const created = await call(organizationCreate, {
    setupRequestId: first.id,
    name: first.organizationName,
    slug: "kaya-dans",
    planId: "starter",
    start: "trial",
    owner: {
      firstName: first.firstName,
      lastName: first.lastName,
      email: first.email,
    },
  })
  const tenant = organizationCreate.response.parse(await created.json())
  const after = setupRequestsList.response.parse(
    await (await call(setupRequestsList)).json()
  )
  expect(after.items.map((r) => r.id)).not.toContain(first.id)
  expect(after.total).toBe(queue.total - 1)

  const resent = ownerInviteResend.response.parse(
    await (
      await call(ownerInviteResend, {
        organizationId: tenant.organization.id,
      })
    ).json()
  )
  expect(resent.email).toBe(first.email)
  const accepted = await call(ownerInviteResend, { organizationId: "org_pro" })
  expect(await accepted.json()).toMatchObject({ reason: "not_invited" })
})

test("a suspension keeps its reason and lifting it restores the status", async () => {
  const seeded = tenantGet.response.parse(
    await (await call(tenantGet, { organizationId: "org_suspended" })).json()
  )
  expect(seeded.suspension).toMatchObject({ byName: "Deniz Aydın" })

  signIn("per_deniz")
  const suspended = organizationSuspend.response.parse(
    await (
      await call(organizationSuspend, {
        organizationId: "org_trial",
        reason: "Sahte kayıt şüphesi",
      })
    ).json()
  )
  expect(suspended.organization.status).toBe("suspended")
  const twice = await call(organizationSuspend, {
    organizationId: "org_trial",
    reason: "Yine",
  })
  expect(await twice.json()).toMatchObject({ reason: "already_suspended" })
  const detail = tenantGet.response.parse(
    await (await call(tenantGet, { organizationId: "org_trial" })).json()
  )
  expect(detail.suspension).toMatchObject({
    reason: "Sahte kayıt şüphesi",
    previousStatus: "trial",
  })

  const resumed = organizationResume.response.parse(
    await (
      await call(organizationResume, { organizationId: "org_trial" })
    ).json()
  )
  expect(resumed.organization.status).toBe("trial")
  const notSuspended = await call(organizationResume, {
    organizationId: "org_trial",
  })
  expect(await notSuspended.json()).toMatchObject({ reason: "not_suspended" })
})

test("grace keeps a late organization working, up to 30 days in all", async () => {
  const grant = (days: 3 | 7 | 14) =>
    call(subscriptionGraceGrant, {
      organizationId: "org_starter",
      days,
      reason: "Havale bekleniyor",
    })
  const first = subscriptionGraceGrant.response.parse(
    await (await grant(14)).json()
  )
  expect(first.subscription.graceDays).toBe(14)
  expect(Date.parse(first.subscription.periodEndsAt)).toBeGreaterThan(
    Date.now()
  )
  const second = subscriptionGraceGrant.response.parse(
    await (await grant(14)).json()
  )
  // A later grant extends the running deadline; it does not start over.
  expect(
    Date.parse(second.subscription.periodEndsAt) -
      Date.parse(first.subscription.periodEndsAt)
  ).toBe(14 * 24 * 60 * 60 * 1000)
  expect(await (await grant(3)).json()).toMatchObject({
    reason: "grace_limit",
  })
  const onTime = await call(subscriptionGraceGrant, {
    organizationId: "org_pro",
    days: 3,
    reason: "Deneme",
  })
  expect(await onTime.json()).toMatchObject({ reason: "not_past_due" })
})

test("a plan edit publishes the next version; running subscriptions keep theirs", async () => {
  const plans = plansList.response.parse(await (await call(plansList)).json())
  const pro = plans.items.find((p) => p.id === "pro" && p.version === 1)
  if (!pro) throw new Error("no seeded Pro plan")
  const edit = {
    planId: "pro",
    baseVersion: 1,
    limits: pro.limits,
    features: pro.features,
    priceMonthly: pro.priceMonthly,
    priceYearly: pro.priceYearly,
    note: "",
  }
  signIn("per_deniz")
  const same = await call(planVersionPublish, edit)
  expect(await same.json()).toMatchObject({ reason: "no_change" })

  const published = planVersionPublish.response.parse(
    await (
      await call(planVersionPublish, {
        ...edit,
        priceMonthly: { amountMinor: 1_200_000, currency: "TRY" },
        note: "Aralık fiyat güncellemesi",
      })
    ).json()
  )
  expect(published).toMatchObject({ id: "pro", version: 2, name: "Pro" })
  const stale = await call(planVersionPublish, {
    ...edit,
    priceYearly: { amountMinor: 1, currency: "TRY" },
  })
  expect(await stale.json()).toMatchObject({ reason: "stale_version" })

  const releases = planReleasesList.response.parse(
    await (await call(planReleasesList)).json()
  )
  expect(releases.items[0]).toMatchObject({
    planId: "pro",
    version: 2,
    byName: "Deniz Aydın",
    note: "Aralık fiyat güncellemesi",
  })
  const ritim = tenantGet.response.parse(
    await (await call(tenantGet, { organizationId: "org_pro" })).json()
  )
  expect(ritim.subscription?.planVersion).toBe(1)
})

test("support opens a tenant read only; only the platform owner opens writing", async () => {
  const tickets = supportTicketsList.response.parse(
    await (await call(supportTicketsList, { status: "open" })).json()
  )
  expect(tickets.items.map((t) => t.organizationName)).toContain("Nefes Yoga")

  signIn("per_selin")
  const started = supportSessionStart.response.parse(
    await (
      await call(supportSessionStart, {
        organizationId: "org_starter",
        reason: "Üye limiti talebi",
      })
    ).json()
  )
  expect(started.session).toMatchObject({ access: "read", endedAt: null })
  expect(started.binding).toMatchObject({
    scope: "organization",
    organizationId: "org_starter",
  })
  const session = sessionCurrent.response.parse(
    await (await call(sessionCurrent)).json()
  )
  expect(session?.bindings.map((b) => b.id)).toContain(started.binding.id)
  const again = await call(supportSessionStart, {
    organizationId: "org_trial",
    reason: "İkinci",
  })
  expect(await again.json()).toMatchObject({ reason: "support_active" })

  // Someone else with the same name gets neither the session nor its binding.
  await db.people.update((q) => q.where({ id: "per_ayse" }), {
    data(person) {
      person.firstName = "Selin"
      person.lastName = "Koç"
    },
  })
  signIn("per_ayse")
  const namesake = sessionCurrent.response.parse(
    await (await call(sessionCurrent)).json()
  )
  expect(namesake?.bindings.map((b) => b.id)).not.toContain(started.binding.id)
  signIn("per_selin")

  const invite = (centerId: string) =>
    call(peopleInvite, {
      centerId,
      firstName: "Ece",
      lastName: "Kara",
      email: "ece.kara@example.com",
    })
  const blocked = await invite("ctr_starter_moda")
  expect(await blocked.json()).toMatchObject({ reason: "support_read_only" })
  const notOwner = await call(supportSessionElevate, {
    sessionId: started.session.id,
    reason: "Deneme",
  })
  expect(notOwner.status).toBe(403)

  const ended = supportSessionEnd.response.parse(
    await (
      await call(supportSessionEnd, { sessionId: started.session.id })
    ).json()
  )
  expect(ended.endedAt).not.toBeNull()
  expect(await (await call(supportSessionCurrent)).json()).toBeNull()

  signIn("per_deniz")
  const own = await call(supportSessionStart, {
    organizationId: "org_business",
    reason: "Kendi organizasyonum",
  })
  expect(await own.json()).toMatchObject({ reason: "has_binding" })
  const visit = supportSessionStart.response.parse(
    await (
      await call(supportSessionStart, {
        organizationId: "org_starter",
        reason: "Limit ayarı",
      })
    ).json()
  )
  // A read session holds only that tenant: Deniz's own organization stays writable.
  const ownWrite = await call(peopleInvite, {
    centerId: "ctr_biz_besiktas",
    firstName: "Ece",
    lastName: "Kara",
    email: "ece.kara@example.com",
  })
  expect(await ownWrite.json()).not.toMatchObject({
    reason: "support_read_only",
  })
  const writing = supportSessionElevate.response.parse(
    await (
      await call(supportSessionElevate, {
        sessionId: visit.session.id,
        reason: "Sahibin isteğiyle davet gönderilecek",
      })
    ).json()
  )
  expect(writing).toMatchObject({ access: "write" })
  const open = await invite("ctr_starter_moda")
  expect(await open.json()).not.toMatchObject({ reason: "support_read_only" })
  await call(supportSessionEnd, { sessionId: visit.session.id })

  const log = supportSessionsList.response.parse(
    await (await call(supportSessionsList)).json()
  )
  // Two seeded sessions and the two above, which every one is kept.
  expect(log.total).toBe(4)
  expect(log.items.filter((s) => s.endedAt === null)).toEqual([])
})

test("the platform audit log keeps what the team did, and not what was refused", async () => {
  const log = async () =>
    platformAuditList.response.parse(
      await (await call(platformAuditList, {})).json()
    ).items
  signIn("per_selin")
  const seeded = await log()
  expect(seeded.map((e) => e.action)).toEqual(
    expect.arrayContaining([
      "organization_suspend",
      "support_start",
      "plan_publish",
    ])
  )
  await call(organizationSuspend, {
    organizationId: "org_trial",
    reason: "Denetim kaydı denemesi",
  })
  // Refused: already suspended. No second line.
  await call(organizationSuspend, { organizationId: "org_trial", reason: "x" })
  const after = await log()
  expect(after).toHaveLength(seeded.length + 1)
  // Tests pin the clock, so lines tie on time: find this one by its reason.
  expect(
    after.find((e) => e.detail === "Denetim kaydı denemesi")
  ).toMatchObject({
    action: "organization_suspend",
    actorName: "Selin Koç",
    organizationName: "Akış Pilates",
  })
  const only = platformAuditList.response.parse(
    await (await call(platformAuditList, { action: "support_start" })).json()
  )
  expect(only.items.length).toBeGreaterThan(0)
  expect(only.items.every((e) => e.action === "support_start")).toBe(true)
})

test("only the platform owner changes the team, and the last owner stays", async () => {
  const team = async () =>
    platformTeamList.response.parse(
      await (await call(platformTeamList, {})).json()
    ).items
  signIn("per_selin")
  const seeded = await team()
  expect(seeded.map((m) => [m.name, m.role])).toEqual([
    ["Deniz Aydın", "platform_owner"],
    ["Selin Koç", "platform_manager"],
  ])
  const byManager = await call(platformMemberInvite, {
    firstName: "Ali",
    lastName: "Can",
    email: "ali.can@example.com",
    role: "platform_manager",
  })
  expect(byManager.status).toBe(403)

  signIn("per_deniz")
  const invited = platformMemberInvite.response.parse(
    await (
      await call(platformMemberInvite, {
        firstName: "Ali",
        lastName: "Can",
        email: "Ali.Can@example.com",
        role: "platform_manager",
      })
    ).json()
  )
  expect(invited).toMatchObject({
    status: "invited",
    email: "ali.can@example.com",
  })
  const again = await call(platformMemberInvite, {
    firstName: "Ali",
    lastName: "Can",
    email: "ali.can@example.com",
    role: "platform_owner",
  })
  expect(await again.json()).toMatchObject({ reason: "already_member" })

  const owner = seeded[0]
  const demote = await call(platformMemberRoleChange, {
    bindingId: owner?.bindingId,
    role: "platform_manager",
  })
  expect(await demote.json()).toMatchObject({ reason: "last_owner" })
  const remove = await call(platformMemberRemove, {
    bindingId: owner?.bindingId,
  })
  expect(await remove.json()).toMatchObject({ reason: "last_owner" })

  // With a second active owner, the first may step down.
  const selin = seeded[1]
  await call(platformMemberRoleChange, {
    bindingId: selin?.bindingId,
    role: "platform_owner",
  })
  const stepDown = platformMemberRoleChange.response.parse(
    await (
      await call(platformMemberRoleChange, {
        bindingId: owner?.bindingId,
        role: "platform_manager",
      })
    ).json()
  )
  expect(stepDown.role).toBe("platform_manager")
  // Back as it was, for the tests after this one.
  signIn("per_selin")
  await call(platformMemberRoleChange, {
    bindingId: owner?.bindingId,
    role: "platform_owner",
  })
  signIn("per_deniz")
  await call(platformMemberRoleChange, {
    bindingId: selin?.bindingId,
    role: "platform_manager",
  })
  await call(platformMemberRemove, { bindingId: invited.bindingId })
  expect(await team()).toHaveLength(2)
})

test("announcements start as drafts; a published one stays as it was sent", async () => {
  signIn("per_selin")
  const seeded = announcementsList.response.parse(
    await (await call(announcementsList)).json()
  ).items
  expect(seeded.map((a) => a.status)).toEqual(["draft", "published"])

  const draft = announcementSave.response.parse(
    await (
      await call(announcementSave, {
        title: "Yeni ödeme yöntemi",
        body: "Havale bildirimi artık uygulamadan yapılabiliyor.",
        planIds: [],
      })
    ).json()
  )
  expect(draft).toMatchObject({ status: "draft", authorName: "Selin Koç" })
  const sent = announcementPublish.response.parse(
    await (await call(announcementPublish, { id: draft.id })).json()
  )
  expect(sent.publishedAt).not.toBeNull()
  const change = await call(announcementSave, {
    id: draft.id,
    title: "Değişti",
    body: "Değişti",
    planIds: [],
  })
  expect(await change.json()).toMatchObject({ reason: "already_published" })
  const remove = await call(announcementDelete, { id: draft.id })
  expect(await remove.json()).toMatchObject({ reason: "already_published" })

  const seededDraft = seeded[0]
  await call(announcementDelete, { id: seededDraft?.id })
  const after = announcementsList.response.parse(
    await (await call(announcementsList)).json()
  ).items
  expect(after.map((a) => a.title)).not.toContain(seededDraft?.title)
  expect(after.map((a) => a.title)).toContain("Yeni ödeme yöntemi")
})

test("only the platform owner changes the settings, and new trials and support sessions use them", async () => {
  const read = platformSettingsGet.response.parse(
    await (await call(platformSettingsGet)).json()
  )
  expect(read).toMatchObject({
    trialDays: 14,
    supportSessionMinutes: 30,
    supportEmail: "destek@example.com",
    updatedAt: null,
  })
  const next = {
    trialDays: 21,
    supportSessionMinutes: 45,
    supportEmail: "yardim@example.com",
  }

  signIn("per_selin")
  expect((await call(platformSettingsSave, next)).status).toBe(403)

  signIn("per_deniz")
  const saved = platformSettingsSave.response.parse(
    await (await call(platformSettingsSave, next)).json()
  )
  expect(saved).toMatchObject({ ...next, updatedByName: "Deniz Aydın" })
  const log = platformAuditList.response.parse(
    await (await call(platformAuditList, { action: "settings_change" })).json()
  )
  expect(log.items).toHaveLength(1)

  const tenant = organizationCreate.response.parse(
    await (
      await call(organizationCreate, {
        name: "Ayar Dans",
        slug: "ayar-dans",
        planId: "starter",
        start: "trial",
        owner: {
          firstName: "Ece",
          lastName: "Ayar",
          email: "ece.ayar@example.com",
        },
      })
    ).json()
  )
  const { createdAt, trialEndsAt } = tenant.organization
  expect(Date.parse(trialEndsAt ?? "") - Date.parse(createdAt)).toBe(
    21 * 86_400_000
  )

  signIn("per_selin")
  const started = supportSessionStart.response.parse(
    await (
      await call(supportSessionStart, {
        organizationId: "org_trial",
        reason: "Ayar denemesi",
      })
    ).json()
  )
  const { startedAt, expiresAt } = started.session
  expect(Date.parse(expiresAt) - Date.parse(startedAt)).toBe(45 * 60_000)
})
