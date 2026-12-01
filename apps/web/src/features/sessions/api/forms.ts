import { fromDate, toCalendarDate } from "@internationalized/date"
import { enrollment, sessionLevel } from "@workspace/contracts/organization"
import { calendarDate, localTime } from "@workspace/contracts/primitives"
import {
  editScope,
  roleCapacity,
  sessionChanges,
  type SessionDraft,
} from "@workspace/contracts/schedule"
import { z } from "zod"

/** The fields of the session edit form, as the inputs hold them. */
export const sessionEditForm = z.object({
  scope: editScope,
  date: calendarDate,
  startTime: localTime,
  durationMinutes: z.number().int().min(15).max(480),
  roomId: z.string().min(1),
  instructorId: z.string().min(1),
  capacity: z.number().int().positive(),
  /** Only for sessions with role balance. */
  roleCapacity: roleCapacity.optional(),
})
export type SessionEditForm = z.infer<typeof sessionEditForm>

/** Only what the person changed, or null when nothing did. */
export function sessionEditChanges(
  initial: SessionEditForm,
  current: SessionEditForm
) {
  const changed = Object.fromEntries(
    Object.entries(current).filter(
      ([key, value]) =>
        key !== "scope" &&
        JSON.stringify(value) !== JSON.stringify(Reflect.get(initial, key))
    )
  )
  const result = sessionChanges.safeParse(changed)
  return result.success ? result.data : null
}

/** Cancelling a session always needs a reason. */
export const sessionCancelForm = z.object({
  scope: editScope,
  reason: z.string().trim().min(1),
})

/** The fields of the new session form, as the inputs hold them. */
export const sessionCreateForm = z
  .object({
    disciplineId: z.string().min(1),
    roomId: z.string().min(1),
    instructorId: z.string().min(1),
    date: calendarDate,
    startTime: localTime,
    durationMinutes: z.number().int().min(15).max(480),
    capacity: z.number().int().positive(),
    level: sessionLevel,
    enrollment,
    roleBalance: z.boolean(),
    leaders: z.number().int().nonnegative(),
    followers: z.number().int().nonnegative(),
    seatSelection: z.boolean(),
    weeks: z.number().int().min(1).max(26),
  })
  .refine(
    (form) =>
      !form.roleBalance ||
      (form.leaders <= form.capacity && form.followers <= form.capacity),
    { path: ["leaders"], message: "role_over_capacity" }
  )
export type SessionCreateForm = z.infer<typeof sessionCreateForm>

/** The request the form sends; role places only with role balance. */
export function sessionDraftOf(
  form: SessionCreateForm,
  centerId: string
): SessionDraft {
  return {
    centerId,
    disciplineId: form.disciplineId,
    title: null,
    roomId: form.roomId,
    instructorId: form.instructorId,
    assistantIds: [],
    date: form.date,
    startTime: form.startTime,
    durationMinutes: form.durationMinutes,
    capacity: form.capacity,
    level: form.level,
    options: {
      enrollment: form.enrollment,
      roleCapacity: form.roleBalance
        ? { leader: form.leaders, follower: form.followers }
        : null,
      seatSelection: form.seatSelection,
      levelPrerequisite: form.level === "advanced" ? "intermediate" : null,
    },
    weeks: form.weeks,
  }
}

function pad(n: number) {
  return String(n).padStart(2, "0")
}

/** The local date and wall-clock time of an instant at the center. */
export function localParts(utc: string, timeZone: string) {
  const zoned = fromDate(new Date(utc), timeZone)
  return {
    date: toCalendarDate(zoned).toString(),
    time: `${pad(zoned.hour)}:${pad(zoned.minute)}`,
  }
}
