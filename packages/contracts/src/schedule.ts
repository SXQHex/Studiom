import { z } from "zod"

import { defineOperation, listResponse } from "./operation"
import { enrollment, sessionLevel } from "./organization"
import { calendarDate, id, localTime, utcDateTime } from "./primitives"
import { ruleReason } from "./rules"

export const roleCapacity = z.object({
  leader: z.number().int().nonnegative(),
  follower: z.number().int().nonnegative(),
})
export type RoleCapacity = z.infer<typeof roleCapacity>

/** The single scheduling concept; recurrence is a property of a session (ADR-004). */
export const session = z.object({
  id,
  centerId: id,
  roomId: id,
  disciplineId: id,
  /**
   * The class's own name ("Arjantin tango teknik", "Özel ders"), as the program lists it;
   * null shows the discipline's name.
   */
  title: z.string().min(1).nullable(),
  instructorId: id,
  assistantIds: z.array(id),
  startsAt: utcDateTime,
  endsAt: utcDateTime,
  capacity: z.number().int().positive(),
  level: sessionLevel,
  options: z.object({
    enrollment,
    /** Places per dance role, entered by hand; null without role balance. */
    roleCapacity: roleCapacity.nullable(),
    seatSelection: z.boolean(),
    levelPrerequisite: sessionLevel.nullable(),
  }),
  /** Sessions of one weekly series share the series id. */
  seriesId: id.nullable(),
  /**
   * The day of the series' last session. null for a single session, and for a series that
   * runs on with no end: its sessions are made a rolling window ahead (ADR-004).
   */
  seriesEndsOn: calendarDate.nullable(),
  /** A closed session takes a booking only with a written reason. */
  sales: z.enum(["open", "closed"]),
  status: z.enum(["scheduled", "cancelled"]),
  cancelReason: z.string().nullable(),
})
export type Session = z.infer<typeof session>

export const bookingStatus = z.enum([
  "booked",
  "waitlisted",
  "cancelled",
  /** Cancelled after the free window: the credit stays used. */
  "late_cancelled",
  "attended",
  "no_show",
])
export type BookingStatus = z.infer<typeof bookingStatus>

export const danceRole = z.enum(["leader", "follower"])
export type DanceRole = z.infer<typeof danceRole>

export const booking = z.object({
  id,
  sessionId: id,
  personId: id,
  /** The sold package the booking draws from; null for a trial seat. */
  packageId: id.nullable(),
  status: bookingStatus,
  role: danceRole.nullable(),
  seat: z.string().nullable(),
  /** A makeup fills capacity but does not count toward role balance (ADR-004). */
  isMakeup: z.boolean(),
  /** A course enrollment has priority over single bookings (ADR-021). */
  priority: z.boolean(),
  /** Attendance always records who took it ("X aldı", ADR-003). */
  attendanceTakenBy: id.nullable(),
  createdAt: utcDateTime,
})
export type Booking = z.infer<typeof booking>

/** A session in a list, with the counts a card shows next to its capacity. */
export const sessionListItem = session.extend({
  booked: z.number().int().nonnegative(),
  waitlisted: z.number().int().nonnegative(),
  /** Places of a started session whose attendance is not marked yet. */
  unmarked: z.number().int().nonnegative(),
  /**
   * The person a one-place session (a private lesson) is booked for, shown after its title
   * on the program ("Özel ders · Selin Aksoy"); null otherwise.
   */
  attendeeName: z.string().nullable(),
})
export type SessionListItem = z.infer<typeof sessionListItem>

export const sessionsList = defineOperation("sessions_list_v1", {
  request: z.object({
    centerId: id.optional(),
    instructorId: id.optional(),
    personId: id.optional(),
    from: utcDateTime,
    to: utcDateTime,
  }),
  response: listResponse(sessionListItem),
})

/**
 * A workshop or practice night of Etkinlikler (Ö1). It has its own places, apart from the
 * class model; the program shows it next to the sessions of its room.
 */
export const studioEvent = z.object({
  id,
  centerId: id,
  title: z.string().min(1),
  kind: z.enum(["practice", "workshop"]),
  status: z.enum(["draft", "published", "done", "cancelled"]),
  startsAt: utcDateTime,
  endsAt: utcDateTime,
  /** The room it is held in; null when it is held outside the studio. */
  roomId: id.nullable(),
})
export type StudioEvent = z.infer<typeof studioEvent>

export const eventsList = defineOperation("events_list_v1", {
  request: z.object({ centerId: id, from: utcDateTime, to: utcDateTime }),
  response: listResponse(studioEvent),
})

/** Hours an instructor can teach on one weekday, at the center. */
export const teachingHours = z.object({ from: localTime, to: localTime })
export type TeachingHours = z.infer<typeof teachingHours>

/** Days an instructor is away, with the reason the program shows ("Yıllık izin"). */
export const instructorLeave = z.object({
  from: calendarDate,
  to: calendarDate,
  reason: z.string().min(1),
})
export type InstructorLeave = z.infer<typeof instructorLeave>

/**
 * When and what an instructor teaches at a center (Ö3). The program shades the hours
 * outside it and checks moves, new sessions and teacher changes against it.
 */
export const instructorSchedule = z.object({
  personId: id,
  centerId: id,
  /** Class types the instructor gives, by the program's name ("Salsa orta"). */
  classes: z.array(z.string().min(1)),
  /**
   * Teaching hours Monday to Sunday; null on a day off. A null week means no hours are
   * set, and nothing is checked.
   */
  week: z.array(teachingHours.nullable()).length(7).nullable(),
  leaves: z.array(instructorLeave),
})
export type InstructorSchedule = z.infer<typeof instructorSchedule>

export const instructorSchedulesList = defineOperation(
  "instructor_schedules_list_v1",
  {
    request: z.object({ centerId: id }),
    response: listResponse(instructorSchedule),
  }
)

export const bookingsList = defineOperation("bookings_list_v1", {
  request: z.object({ sessionId: id.optional(), personId: id.optional() }),
  response: listResponse(booking),
})

/** Which sessions of a series a change applies to (ADR-004). */
export const editScope = z.enum(["this", "following", "all"])
export type EditScope = z.infer<typeof editScope>

/** New values for a session. A time is a wall-clock time at the center. */
export const sessionChanges = z
  .object({
    date: calendarDate,
    startTime: localTime,
    durationMinutes: z.number().int().min(15).max(480),
    roomId: id,
    instructorId: id,
    assistantIds: z.array(id),
    capacity: z.number().int().positive(),
    level: sessionLevel,
    /** Only for sessions with role balance. */
    roleCapacity,
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, {
    message: "Nothing to change",
  })
export type SessionChanges = z.infer<typeof sessionChanges>

/** Whether a person can book (or join the series of) a session, and why not. */
export const eligibility = z.object({
  unit: enrollment,
  allowed: z.boolean(),
  reason: ruleReason.nullable(),
  canWaitlist: z.boolean(),
  /** Packages that can pay for it, the one used by default first. */
  packageIds: z.array(id),
  warnings: z.array(z.enum(["open_debt"])),
  /** Sessions with no place left (overall or for the chosen role). */
  fullSessionIds: z.array(id),
})
export type Eligibility = z.infer<typeof eligibility>

/** One participant as staff and teachers see them: no money information (ADR-003). */
export const rosterEntry = z.object({
  booking,
  name: z.string(),
  /** The paying package's name ("8 derslik paket"); null without package. */
  packageName: z.string().nullable(),
  /** Credits left on the paying package; null when unlimited or without package. */
  creditsLeft: z.number().int().nonnegative().nullable(),
  /** Who marked the attendance, shown as "X aldı" (ADR-003). */
  attendanceTakenByName: z.string().nullable(),
})
export type RosterEntry = z.infer<typeof rosterEntry>

/** How many places are taken beyond the limits; resolves when numbers fit again. */
export const capacityWarning = z.object({
  places: z.number().int().nonnegative(),
  leader: z.number().int().nonnegative(),
  follower: z.number().int().nonnegative(),
})
export type CapacityWarning = z.infer<typeof capacityWarning>

export const sessionDetail = z.object({
  session,
  /** null while the session is within its capacity and role places. */
  capacityWarning: capacityWarning.nullable(),
  counts: z.object({
    booked: z.number().int().nonnegative(),
    waitlisted: z.number().int().nonnegative(),
    leaders: z.number().int().nonnegative(),
    followers: z.number().int().nonnegative(),
    takenSeats: z.array(z.string()),
  }),
  roster: z.array(rosterEntry),
  /** The signed-in person as a participant; null when they are not a member here. */
  viewer: z.object({ booking: booking.nullable(), eligibility }).nullable(),
})
export type SessionDetail = z.infer<typeof sessionDetail>

export const sessionsGet = defineOperation("sessions_get_v1", {
  request: z.object({ sessionId: id }),
  response: sessionDetail,
})

/**
 * A new session, or a weekly series of `weeks` sessions sharing one series id; a series
 * with no `weeks` runs on with no end, made a rolling window ahead (ADR-004).
 * The discipline suggests the options; the form may change them (ADR-004).
 */
export const sessionDraft = z.object({
  centerId: id,
  disciplineId: id,
  /** The class's own name; null shows the discipline's name. */
  title: session.shape.title.default(null),
  roomId: id,
  instructorId: id,
  assistantIds: z.array(id).default([]),
  date: calendarDate,
  startTime: localTime,
  durationMinutes: z.number().int().min(15).max(480),
  capacity: z.number().int().positive(),
  level: sessionLevel,
  options: session.shape.options,
  /** 1 is a single session; more repeats it on the same weekday; null never ends. */
  weeks: z.number().int().min(1).max(26).nullable(),
})
export type SessionDraft = z.infer<typeof sessionDraft>

export const sessionsCreate = defineOperation("sessions_create_v1", {
  request: sessionDraft,
  response: z.object({ items: z.array(session) }),
})

/** Returns every session that changed. */
const changedSessions = z.object({ items: z.array(session) })

export const sessionsUpdate = defineOperation("sessions_update_v1", {
  request: z.object({
    sessionId: id,
    scope: editScope,
    changes: sessionChanges,
  }),
  response: changedSessions,
})

export const sessionsCancel = defineOperation("sessions_cancel_v1", {
  request: z.object({
    sessionId: id,
    scope: editScope,
    reason: z.string().trim().min(1),
  }),
  response: changedSessions,
})

const bookingChoice = {
  sessionId: id,
  personId: id,
  /** Omit to use the eligible package that expires first. */
  packageId: id.optional(),
  role: danceRole.optional(),
  seat: z.string().optional(),
}

export const bookingsCreate = defineOperation("bookings_create_v1", {
  request: z.object({
    ...bookingChoice,
    /** Join the waiting list of a full session instead of taking a place. */
    waitlist: z.boolean().default(false),
    /** Booking into a closed session needs a written reason. */
    reason: z.string().trim().min(1).optional(),
    /**
     * A booking of a cancelled session that moves to this makeup, with its package,
     * role and seat (ADR-004). Only the center moves bookings.
     */
    makeupOf: id.optional(),
  }),
  response: booking,
})

/** What joining a course would do, so full sessions can be listed first. */
/** A course from its first upcoming session, or from this one onwards (a fixed group). */
const courseScope = z.enum(["all", "following"]).default("all")

export const seriesPreview = defineOperation("bookings_series_preview_v1", {
  request: z.object({ ...bookingChoice, scope: courseScope }),
  response: z.object({ eligibility, fullSessions: z.array(session) }),
})

/** "Kura katıl": books every upcoming session of the series with priority. */
export const seriesJoin = defineOperation("bookings_series_join_v1", {
  request: z.object({
    ...bookingChoice,
    scope: courseScope,
    /** Enroll although some sessions are full; the screen asks first. */
    confirmFull: z.boolean().default(false),
  }),
  response: z.object({ items: z.array(booking) }),
})

export const bookingsCancel = defineOperation("bookings_cancel_v1", {
  request: z.object({
    bookingId: id,
    /** The center takes a member out of a fixed group: the credit returns without a late cancel. */
    leaveGroup: z.boolean().default(false),
  }),
  response: booking,
})

export const attendanceSet = defineOperation("attendance_set_v1", {
  request: z.object({
    bookingId: id,
    /** `booked` takes a mark back. */
    status: z.enum(["attended", "no_show", "booked"]),
    /** Required once the session ended. */
    reason: z.string().trim().min(1).optional(),
  }),
  response: booking,
})
