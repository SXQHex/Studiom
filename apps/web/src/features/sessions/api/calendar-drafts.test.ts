import type { Session } from "@workspace/contracts/schedule"
import { describe, expect, it } from "vitest"

import { clashingDrafts, draftChanges, placed } from "./calendar-drafts"

function session(id: string, roomId: string, startsAt: string): Session {
  return {
    id,
    centerId: "ctr",
    roomId,
    disciplineId: "dis",
    title: null,
    instructorId: "per",
    assistantIds: [],
    startsAt,
    endsAt: new Date(Date.parse(startsAt) + 60 * 60_000).toISOString(),
    capacity: 10,
    level: "all",
    options: {
      enrollment: "session",
      roleCapacity: null,
      seatSelection: false,
      levelPrerequisite: null,
    },
    seriesId: null,
    seriesEndsOn: null,
    sales: "open",
    status: "scheduled",
    cancelReason: null,
  }
}

const a = session("a", "room1", "2026-12-01T15:00:00.000Z")
const b = session("b", "room1", "2026-12-01T17:00:00.000Z")
const c = session("c", "room2", "2026-12-01T15:00:00.000Z")

describe("calendar drafts", () => {
  it("places a session at its draft when it has one", () => {
    const draft = {
      startsAt: "2026-12-01T16:00:00.000Z",
      endsAt: "2026-12-01T17:00:00.000Z",
    }
    expect(placed(a, new Map([["a", draft]]))).toEqual(draft)
    expect(placed(b, new Map([["a", draft]])).startsAt).toBe(b.startsAt)
  })

  it("flags a draft that overlaps a session in the same room", () => {
    const drafts = new Map([
      [
        "a",
        {
          startsAt: "2026-12-01T16:30:00.000Z",
          endsAt: "2026-12-01T17:30:00.000Z",
        },
      ],
    ])
    expect(clashingDrafts([a, b, c], drafts)).toEqual(new Set(["a"]))
  })

  it("lets sessions touch and ignores other rooms and cancelled ones", () => {
    const drafts = new Map([
      [
        "c",
        {
          startsAt: "2026-12-01T16:00:00.000Z",
          endsAt: "2026-12-01T17:00:00.000Z",
        },
      ],
    ])
    expect(clashingDrafts([a, b, c], drafts).size).toBe(0)
    const cancelled = { ...b, status: "cancelled" as const }
    const over = new Map([
      [
        "a",
        {
          startsAt: "2026-12-01T17:00:00.000Z",
          endsAt: "2026-12-01T18:00:00.000Z",
        },
      ],
    ])
    expect(clashingDrafts([a, cancelled], over).size).toBe(0)
  })

  it("saves a draft as the center's local date, time and length", () => {
    expect(
      draftChanges(
        {
          startsAt: "2026-12-01T21:30:00.000Z",
          endsAt: "2026-12-01T23:00:00.000Z",
        },
        "Europe/Istanbul"
      )
    ).toEqual({ date: "2026-12-02", startTime: "00:30", durationMinutes: 90 })
  })
})
