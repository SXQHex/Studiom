import type { Operation } from "@workspace/contracts/operation"
import {
  applicationClose,
  applicationRoute,
  applicationsList,
  assignmentRequestDecide,
  centerCreate,
  centerManagerAssign,
  centerStatusSet,
  disciplineDelete,
  disciplineSave,
  documentDraftSave,
  documentPublish,
  documentsList,
  messageTemplateSave,
  messageTemplateStatusSet,
  organizationClose,
  organizationOverviewGet,
  organizationReopen,
  organizationTeamGet,
  ownershipGet,
  ownershipTransferStart,
  policiesGet,
  policiesPublish,
  reminderSettingsGet,
  reminderSettingsSave,
  securitySettingsGet,
  setupComplete,
} from "@workspace/contracts/organization-admin"
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest"
import type { z } from "zod"

import { createMockServer } from "../node"

const now = new Date("2026-11-30T06:00:00.000Z")
const origin = "http://studiom.test"

let mock: Awaited<ReturnType<typeof createMockServer>>
beforeAll(async () => {
  mock = await createMockServer(now)
  mock.server.listen({ onUnhandledFrame: "error" })
})
afterAll(() => mock.server.close())
beforeEach(() => {
  mock.setNow(now)
})

async function post(op: Operation, body: unknown) {
  const response = await fetch(`${origin}${op.path}`, {
    method: "POST",
    body: JSON.stringify(body),
  })
  const data: unknown = await response.json()
  return { status: response.status, data }
}

async function ok<Request extends z.ZodType, Response extends z.ZodType>(
  op: Operation<Request, Response>,
  body: z.input<Request>
): Promise<z.output<Response>> {
  const result = await post(op, body)
  expect(result, JSON.stringify(result.data)).toMatchObject({ status: 200 })
  return op.response.parse(result.data)
}

async function refused<Request extends z.ZodType>(
  op: Operation<Request>,
  body: z.input<Request>,
  reason: string
) {
  expect(await post(op, body)).toEqual({
    status: 409,
    data: { code: "conflict", reason },
  })
}

async function forbidden<Request extends z.ZodType>(
  op: Operation<Request>,
  body: z.input<Request>
) {
  expect((await post(op, body)).status).toBe(403)
}

describe("definitions", () => {
  test("Starter keeps one discipline; a used one cannot be deleted", async () => {
    mock.signIn("per_ayse")
    await refused(
      disciplineSave,
      {
        organizationId: "org_starter",
        name: "Yin yoga",
        kind: "yoga",
        defaults: {
          enrollment: "session",
          roleBalance: false,
          seatSelection: false,
        },
      },
      "plan_limit"
    )
    await refused(disciplineDelete, { id: "dis_starter_hatha" }, "in_use")
  })

  test("a new discipline nothing uses can be deleted", async () => {
    mock.signIn("per_mert")
    const created = await ok(disciplineSave, {
      organizationId: "org_pro",
      name: "Lindy hop",
      kind: "dance",
      defaults: {
        enrollment: "series",
        roleBalance: true,
        seatSelection: false,
      },
    })
    await refused(
      disciplineSave,
      {
        ...created,
        organizationId: "org_pro",
        id: undefined,
        name: "lindy hop",
      },
      "name_taken"
    )
    expect(await ok(disciplineDelete, { id: created.id })).toEqual({
      id: created.id,
    })
  })

  test("a template keeps its required fields; transactional texts stay on", async () => {
    mock.signIn("per_mert")
    await refused(
      messageTemplateSave,
      {
        id: "msg_org_pro_credits_low",
        subject: "Paketin azalıyor",
        body: "Merhaba {member_name}, paketin azalıyor, yenilemeyi unutma.",
      },
      "missing_field"
    )
    await refused(
      messageTemplateStatusSet,
      { id: "msg_org_pro_booking_confirmed", status: "archived" },
      "required_template"
    )
  })

  test("reminders need the plan feature", async () => {
    mock.signIn("per_ayse")
    const settings = await ok(reminderSettingsGet, {
      organizationId: "org_starter",
    })
    const { updatedAt: _a, updatedByName: _b, ...input } = settings
    await refused(reminderSettingsSave, input, "plan_feature")
  })

  test("publishing a document draft makes the next version", async () => {
    mock.signIn("per_t_mehmet_kara")
    const before = (
      await ok(documentsList, { organizationId: "org_business" })
    ).items.find((d) => d.kind === "contract")
    expect(before?.draft).not.toBeNull()
    const published = await ok(documentPublish, {
      id: before?.id ?? "",
      note: "Dondurma süresi eklendi.",
    })
    expect(published.versions[0]).toMatchObject({
      version: 3,
      publishedByName: "Mehmet Kara",
      acceptances: 0,
    })
    expect(published.draft).toBeNull()
    await refused(documentPublish, { id: published.id, note: "" }, "no_draft")
    // Saving the live text again leaves nothing to publish.
    const back = await ok(documentDraftSave, {
      id: published.id,
      draft: published.versions[0]?.body ?? "",
    })
    expect(back.draft).toBeNull()
  })

  test("a policy change is a new version and refuses a stale base", async () => {
    mock.signIn("per_mert")
    const current = await ok(policiesGet, { organizationId: "org_pro" })
    const live = current.versions[0]
    if (!live) throw new Error("no policy")
    const next = await ok(policiesPublish, {
      organizationId: "org_pro",
      baseVersion: live.version,
      policy: { ...live.policy, freeCancelHours: 6 },
    })
    expect(next.versions[0]?.version).toBe(live.version + 1)
    await refused(
      policiesPublish,
      {
        organizationId: "org_pro",
        baseVersion: live.version,
        policy: { ...live.policy, freeCancelHours: 2 },
      },
      "stale_version"
    )
  })
})

describe("organization", () => {
  test("Pro opens no second center; an org. manager never reads security", async () => {
    mock.signIn("per_mert")
    await refused(
      centerCreate,
      {
        organizationId: "org_pro",
        name: "Moda",
        city: "İstanbul",
        timeZone: "Europe/Istanbul",
        currency: "TRY",
      },
      "plan_limit"
    )
    await refused(
      centerStatusSet,
      { id: "ctr_pro_kadikoy", status: "archived" },
      "in_use"
    )
    mock.signIn("per_t_mehmet_kara")
    await forbidden(securitySettingsGet, { organizationId: "org_business" })
    await forbidden(ownershipGet, { organizationId: "org_business" })
  })

  test("an org. manager's self-assignment becomes the owner's request", async () => {
    mock.signIn("per_t_mehmet_kara")
    const result = await ok(centerManagerAssign, {
      organizationId: "org_business",
      centerId: "ctr_t_moda",
      personId: "per_t_mehmet_kara",
      previous: "staff",
      note: "Moda'yı yerinde ben yöneteyim.",
    })
    expect(result.outcome).toBe("requested")
    await forbidden(centerManagerAssign, {
      organizationId: "org_business",
      centerId: "ctr_t_moda",
      personId: "per_t_zeynep_ari",
      previous: "staff",
    })

    mock.signIn("per_t_ayse_yilmaz")
    const team = await ok(organizationTeamGet, {
      organizationId: "org_business",
    })
    const pending = team.requests.find((r) => r.centerId === "ctr_t_besiktas")
    const decided = await ok(assignmentRequestDecide, {
      id: pending?.id ?? "",
      decision: "approved",
    })
    expect(decided.status).toBe("approved")
    const after = await ok(organizationTeamGet, {
      organizationId: "org_business",
    })
    const besiktas = after.members.filter(
      (m) => m.role === "center_manager" && m.centerId === "ctr_t_besiktas"
    )
    expect(besiktas.map((m) => m.name)).toEqual(["Mehmet Kara"])
  })

  test("the owner's own appointment is marked as such", async () => {
    mock.signIn("per_t_ayse_yilmaz")
    const result = await ok(centerManagerAssign, {
      organizationId: "org_business",
      centerId: "ctr_t_besiktas",
      personId: "per_t_ayse_yilmaz",
      previous: "staff",
    })
    expect(result).toMatchObject({
      outcome: "assigned",
      member: { selfAssigned: true, centerId: "ctr_t_besiktas" },
    })
  })

  test("closing needs the name, waits for the period end and can be called off", async () => {
    mock.signIn("per_ayse")
    await refused(
      organizationClose,
      { organizationId: "org_starter", confirmName: "nefes", reason: "" },
      "name_mismatch"
    )
    const closing = await ok(organizationClose, {
      organizationId: "org_starter",
      confirmName: "Nefes Yoga",
      reason: "Taşınıyoruz.",
    })
    expect(closing.closure?.effectiveOn).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    await refused(
      ownershipTransferStart,
      { organizationId: "org_starter", toPersonId: "per_ayse" },
      "already_closing"
    )
    const open = await ok(organizationReopen, { organizationId: "org_starter" })
    expect(open.closure).toBeNull()
  })

  test("setup closes only by the owner and the overview shows the steps", async () => {
    mock.signIn("per_cem")
    const before = await ok(organizationOverviewGet, {
      organizationId: "org_trial",
    })
    expect(before.setupCompleted).toBe(false)
    expect(before.steps.find((s) => s.key === "center")?.done).toBe(true)
    expect(before.steps.find((s) => s.key === "disciplines")?.done).toBe(false)
    const after = await ok(setupComplete, { organizationId: "org_trial" })
    expect(after.setupCompleted).toBe(true)
  })
})

describe("applications", () => {
  test("a new application is routed once; a handled one is not touched again", async () => {
    mock.signIn("per_t_mehmet_kara")
    const list = await ok(applicationsList, {
      organizationId: "org_business",
      status: "new",
    })
    const first = list.items[0]
    if (!first) throw new Error("no application")
    const routed = await ok(applicationRoute, {
      id: first.id,
      centerId: "ctr_t_moda",
    })
    expect(routed).toMatchObject({
      status: "routed",
      routing: "manual",
      handledByName: "Mehmet Kara",
    })
    await refused(
      applicationClose,
      { id: first.id, reason: "spam" },
      "already_handled"
    )
  })
})
