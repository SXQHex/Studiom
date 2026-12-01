import type { Session } from "@workspace/contracts/schedule"
import { describe, expect, it } from "vitest"

import {
  durationOf,
  minutesUntil,
  nextSession,
  sessionPhase,
} from "./session-phase"

function session(
  id: string,
  startsAt: string,
  minutes: number,
  status: Session["status"] = "scheduled"
): Session {
  return {
    id,
    centerId: "ctr",
    roomId: "room",
    disciplineId: "dis",
    title: null,
    instructorId: "per",
    assistantIds: [],
    startsAt,
    endsAt: new Date(Date.parse(startsAt) + minutes * 60_000).toISOString(),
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
    status,
    cancelReason: null,
  }
}

const now = new Date("2026-11-04T11:20:00Z")

describe("session phase", () => {
  it("follows the clock", () => {
    expect(sessionPhase(session("a", "2026-11-04T09:30:00Z", 50), now)).toBe(
      "ended"
    )
    expect(sessionPhase(session("b", "2026-11-04T11:00:00Z", 60), now)).toBe(
      "live"
    )
    expect(sessionPhase(session("c", "2026-11-04T11:30:00Z", 60), now)).toBe(
      "upcoming"
    )
    expect(
      sessionPhase(session("d", "2026-11-04T11:00:00Z", 60, "cancelled"), now)
    ).toBe("cancelled")
  })

  it("counts minutes and duration", () => {
    const s = session("c", "2026-11-04T11:30:00Z", 90)
    expect(minutesUntil(s, now)).toBe(10)
    expect(durationOf(s)).toBe(90)
  })

  it("picks the running session, else the soonest upcoming one", () => {
    const list = [
      session("late", "2026-11-04T16:00:00Z", 60),
      session("gone", "2026-11-04T08:00:00Z", 60),
      session("off", "2026-11-04T11:25:00Z", 60, "cancelled"),
      session("soon", "2026-11-04T11:30:00Z", 60),
    ]
    expect(nextSession(list, now)?.id).toBe("soon")
    expect(
      nextSession([...list, session("now", "2026-11-04T11:00:00Z", 60)], now)
        ?.id
    ).toBe("now")
  })
})
