import { z } from "zod"

import { defineOperation, listResponse } from "./operation"
import { enrollment, sessionLevel } from "./organization"
import { calendarDate, id, localTime, money, utcDateTime } from "./primitives"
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
  /** Its own places, apart from the classes; null only outside, when unlimited. */
  capacity: z.number().int().positive().nullable(),
  /** A workshop's fee; a practice night is free (null). */
  fee: money.nullable(),
  /** The package templates whose holders may join a practice night. */
  templateIds: z.array(id),
  /** The teachers on duty. */
  instructorIds: z.array(id),
  /** The document a member accepts before registering; null when none is asked. */
  documentId: id.nullable(),
  cancelReason: z.string().nullable(),
})
export type StudioEvent = z.infer<typeof studioEvent>

export const eventsList = defineOperation("events_list_v1", {
  request: z.object({ centerId: id, from: utcDateTime, to: utcDateTime }),
  response: listResponse(studioEvent),
})

/** A member's place at an event and how it is paid. */
export const eventRegistration = z.object({
  id,
  eventId: id,
  personId: id,
  status: z.enum(["active", "cancelled"]),
  /** Free for a practice night; a workshop is paid at once or owed. */
  payment: z.enum(["free", "paid", "due"]),
  amount: money.nullable(),
  method: z.enum(["transfer", "cash", "card"]).nullable(),
  /** What the desk should check at the door, such as a frozen package. */
  warning: z.string().nullable(),
  /** The attendance mark; null until the desk marks the person. */
  mark: z.enum(["attended", "no_show"]).nullable(),
  /** Why the place was cancelled ("Kaydı iptal et"). */
  cancelReason: z.string().nullable(),
})
export type EventRegistration = z.infer<typeof eventRegistration>

/** An event in the Etkinlikler list, with its active places and unpaid ones. */
export const eventListItem = studioEvent.extend({
  registered: z.number().int().nonnegative(),
  due: z.object({ count: z.number().int().nonnegative(), amount: money }),
})
export type EventListItem = z.infer<typeof eventListItem>

export const centerEventsList = defineOperation("center_events_list_v1", {
  request: z.object({ centerId: id }),
  response: listResponse(eventListItem),
})

/** A new event, saved as a draft; publishing is a step of its own. */
export const eventCreate = defineOperation("event_create_v1", {
  request: z.object({
    centerId: id,
    title: z.string().trim().min(1).max(80),
    kind: studioEvent.shape.kind,
    startsAt: utcDateTime,
    endsAt: utcDateTime,
    roomId: id.nullable(),
    capacity: studioEvent.shape.capacity,
    fee: money.nullable(),
    templateIds: z.array(id),
    instructorIds: z.array(id).min(1),
    documentId: id.nullable(),
  }),
  response: studioEvent,
})

/** An event changed in its sheet ("Etkinliği düzenle"): a draft or a published one. */
export const eventUpdate = defineOperation("event_update_v1", {
  request: eventCreate.request.omit({ centerId: true }).extend({ eventId: id }),
  response: studioEvent,
})

/**
 * The attendance of an event (target `ed-act`, `ed-why`): it starts at the real start time,
 * with a reason when that differs from the plan, and closes once everyone is marked.
 */
export const eventAttendance = z.object({
  eventId: id,
  /** The real start time typed when the attendance began ("Fiilî başlangıç"). */
  actualStart: localTime.nullable(),
  /** Why the real start differs from the plan, or why the marks were corrected. */
  reason: z.string().nullable(),
  closedAt: utcDateTime.nullable(),
  /** The teachers on duty whose duty is confirmed ("Görev doğrulandı"). */
  verifiedInstructorIds: z.array(id),
})
export type EventAttendance = z.infer<typeof eventAttendance>

/** A place at the event with the member's name and the package they hold ("Hak"). */
export const eventPlace = eventRegistration.extend({
  name: z.string().min(1),
  packageName: z.string().nullable(),
})
export type EventPlace = z.infer<typeof eventPlace>

/** One event on the center desk (target `etkinlik`). */
export const eventDetail = defineOperation("event_detail_v1", {
  request: z.object({ eventId: id }),
  response: z.object({
    event: studioEvent,
    places: z.array(eventPlace),
    attendance: eventAttendance,
    /** The names of the packages that let their holders join a practice night. */
    productNames: z.array(z.string()),
    /** The title of the document a member accepts; null when none is asked. */
    documentTitle: z.string().nullable(),
    /** The teachers on duty, by full name. */
    duty: z.array(z.object({ instructorId: id, name: z.string().min(1) })),
  }),
})
export type EventDetail = z.infer<typeof eventDetail.response>

/** Why a member cannot take a place at the event (target `eligible`). */
export const eventCandidateBlock = z.discriminatedUnion("reason", [
  z.object({ reason: z.literal("inactive_member") }),
  /** A practice night is for holders of its packages. */
  z.object({ reason: z.literal("no_package") }),
  /** The member has not accepted the event's document. */
  z.object({ reason: z.literal("documents_pending") }),
])
export type EventCandidateBlock = z.infer<typeof eventCandidateBlock>

/** A member of the center the desk can register ("Katılımcı ekle"). */
export const eventCandidate = z.object({
  personId: id,
  name: z.string().min(1),
  packageName: z.string().nullable(),
  block: eventCandidateBlock.nullable(),
  /** An open debt is a warning; the place is still taken (ADR-021, S24). */
  debt: money.nullable(),
})
export type EventCandidate = z.infer<typeof eventCandidate>

export const eventCandidates = defineOperation("event_candidates_v1", {
  request: z.object({ eventId: id }),
  response: listResponse(eventCandidate),
})

/** A place taken at the desk: free, paid now or owed (`#er-sheet`). */
export const eventRegister = defineOperation("event_register_v1", {
  request: z.object({
    eventId: id,
    personId: id,
    /** A workshop's fee: taken now or owed; null for a free event. */
    payment: z.enum(["paid", "due"]).nullable(),
    method: z.enum(["transfer", "cash"]).nullable(),
  }),
  response: eventRegistration,
})

/** "Ödemeyi al": an owed fee is taken. */
export const eventRegistrationPay = defineOperation(
  "event_registration_pay_v1",
  {
    request: z.object({
      registrationId: id,
      method: z.enum(["transfer", "cash", "card"]),
    }),
    response: eventRegistration,
  }
)

/** "Kaydı iptal et": the place is given back, with a reason for the history. */
export const eventRegistrationCancel = defineOperation(
  "event_registration_cancel_v1",
  {
    request: z.object({
      registrationId: id,
      reason: z.string().trim().min(1),
    }),
    response: eventRegistration,
  }
)

/** "Yayınla": a draft opens for registration. */
export const eventPublish = defineOperation("event_publish_v1", {
  request: z.object({ eventId: id }),
  response: studioEvent,
})

/** "Etkinliği iptal et": every place is cancelled with the event; it cannot reopen. */
export const eventCancel = defineOperation("event_cancel_v1", {
  request: z.object({ eventId: id, reason: z.string().trim().min(1) }),
  response: studioEvent,
})

/** "Etkinliği tamamla": attendance closed, duties confirmed and nothing owed. */
export const eventComplete = defineOperation("event_complete_v1", {
  request: z.object({ eventId: id }),
  response: studioEvent,
})

/** "Yoklamayı başlat" on the event's day, at its real start time. */
export const eventAttendanceStart = defineOperation(
  "event_attendance_start_v1",
  {
    request: z.object({
      eventId: id,
      actualStart: localTime,
      reason: z.string().trim().min(1).nullable(),
    }),
    response: eventAttendance,
  }
)

/** One person marked "Geldi" or "Gelmedi". */
export const eventAttendanceMark = defineOperation("event_attendance_mark_v1", {
  request: z.object({
    registrationId: id,
    mark: z.enum(["attended", "no_show"]),
  }),
  response: eventRegistration,
})

/** "Yoklamayı kapat": every active place must be marked first. */
export const eventAttendanceClose = defineOperation(
  "event_attendance_close_v1",
  {
    request: z.object({ eventId: id }),
    response: eventAttendance,
  }
)

/** "Düzeltmeyi kaydet": the marks and the real start of a closed attendance, with a reason. */
export const eventAttendanceCorrect = defineOperation(
  "event_attendance_correct_v1",
  {
    request: z.object({
      eventId: id,
      actualStart: localTime,
      reason: z.string().trim().min(1),
      marks: z.array(
        z.object({
          registrationId: id,
          mark: z.enum(["attended", "no_show"]),
        })
      ),
    }),
    response: eventAttendance,
  }
)

/** "Doğrula": a teacher's duty is confirmed once the attendance is closed. */
export const eventDutyVerify = defineOperation("event_duty_verify_v1", {
  request: z.object({ eventId: id, instructorId: id }),
  response: eventAttendance,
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
    /** Only for sessions with role balance; null turns the role places off. */
    roleCapacity: roleCapacity.nullable(),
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
  /** Booked by a manager past the capacity, with a written reason (ADR-021). */
  overCapacity: z.boolean(),
})
export type RosterEntry = z.infer<typeof rosterEntry>

/**
 * The attendance of a session as a whole (target `seans`). It opens by itself when the
 * session starts, or earlier when the center or the teacher starts it ("Yoklamayı başlat").
 * Closing it locks the marks and spends the credits; a closed attendance changes only
 * through a manager's correction with a reason (ADR-021).
 */
export const sessionAttendance = z.object({
  /** When it opened: by hand, or the session's start. null before either. */
  startedAt: utcDateTime.nullable(),
  /** Who started it by hand; null when it opened with the session. */
  startedBy: z.enum(["center", "teacher"]).nullable(),
  closedAt: utcDateTime.nullable(),
  closedBy: z.enum(["center", "teacher"]).nullable(),
  /** The last correction of a closed attendance. */
  correction: z
    .object({ at: utcDateTime, reason: z.string().min(1) })
    .nullable(),
})
export type SessionAttendance = z.infer<typeof sessionAttendance>

/**
 * Why a waiting person gets no offer while it holds: their package ran out of days. They
 * keep their place in the queue and the offer goes to the next one.
 */
export const waitlistHold = z.object({
  reason: z.literal("package_expired"),
  on: calendarDate,
})
export type WaitlistHold = z.infer<typeof waitlistHold>

/** One person on a session's waiting list, waiting or with the outcome of their offer. */
export const waitlistLine = z.object({
  bookingId: id,
  personId: id,
  name: z.string().min(1),
  role: danceRole.nullable(),
  packageName: z.string().nullable(),
  creditsLeft: z.number().int().nonnegative().nullable(),
  joinedAt: utcDateTime,
  status: z.enum([
    "waiting",
    "offered",
    "accepted",
    "declined",
    "expired",
    "removed",
  ]),
  /** The running offer; the place is held until it lapses or the session starts. */
  offer: z
    .object({ offeredAt: utcDateTime, expiresAt: utcDateTime })
    .nullable(),
  /** When an offer was accepted, declined or lapsed, or the person was taken off. */
  resolvedAt: utcDateTime.nullable(),
  hold: waitlistHold.nullable(),
  /** An open debt is a warning; it does not stop an offer (ADR-021). */
  debt: money.nullable(),
})
export type WaitlistLine = z.infer<typeof waitlistLine>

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
  /** Bookings cancelled by their member; the center's list shows them faded. */
  cancelled: z.array(rosterEntry),
  attendance: sessionAttendance,
  /** null when the plan has no waiting list (ADR-010). */
  waitlist: z
    .object({
      /** Booking policy: how long an offered place is held (`offerMinutes`). */
      offerMinutes: z.number().int().positive(),
      /** Queue order first, then the outcomes, the latest first. */
      lines: z.array(waitlistLine),
    })
    .nullable(),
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
    /** Why the sessions change, kept with the change ("Gerekçe", optional). */
    reason: z.string().trim().min(1).optional(),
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
    /**
     * A manager books past the capacity or the role's places, with a written reason
     * (ADR-021). Members never see this path.
     */
    overCapacity: z.object({ reason: z.string().trim().min(1) }).optional(),
  }),
  response: booking,
})

/** Why the center cannot book a person into a session (target `#ap-sheet`). */
export const candidateBlock = z.discriminatedUnion("reason", [
  z.object({ reason: z.literal("package_expired"), on: calendarDate }),
  z.object({ reason: z.literal("inactive_member") }),
  /** Waiting list only: the person's category still has places to book. */
  z.object({
    reason: z.literal("role_has_room"),
    role: danceRole,
    places: z.number().int().positive(),
  }),
])
export type CandidateBlock = z.infer<typeof candidateBlock>

/** A member of the center the desk can book or put on the waiting list. */
export const sessionCandidate = z.object({
  personId: id,
  name: z.string().min(1),
  /** The person's dance category; null when the session has no role places. */
  role: danceRole.nullable(),
  packageName: z.string().nullable(),
  creditsLeft: z.number().int().nonnegative().nullable(),
  /** The package ran out of days ("süresi doldu"). */
  packageExpired: z.boolean(),
  block: candidateBlock.nullable(),
  /** An open debt is a warning; the booking goes through (ADR-021). */
  debt: money.nullable(),
  /** Waiting list only: they may join, but get no offer while this holds. */
  hold: waitlistHold.nullable(),
})
export type SessionCandidate = z.infer<typeof sessionCandidate>

export const sessionCandidates = defineOperation("session_candidates_v1", {
  request: z.object({ sessionId: id, purpose: z.enum(["book", "waitlist"]) }),
  response: listResponse(sessionCandidate),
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
  }),
  response: booking,
})

const attendanceMark = z.object({
  bookingId: id,
  status: z.enum(["attended", "no_show"]),
})

/** Opens the attendance before the session starts ("Yoklamayı başlat"). */
export const attendanceStart = defineOperation("attendance_start_v1", {
  request: z.object({ sessionId: id }),
  response: sessionAttendance,
})

/** Locks the marks and spends the credits; every place must be marked first. */
export const attendanceClose = defineOperation("attendance_close_v1", {
  request: z.object({ sessionId: id }),
  response: sessionAttendance,
})

/** Changes the marks of a closed attendance: a manager, with a reason (ADR-021). */
export const attendanceCorrect = defineOperation("attendance_correct_v1", {
  request: z.object({
    sessionId: id,
    marks: z.array(attendanceMark).min(1),
    reason: z.string().trim().min(1),
  }),
  response: sessionAttendance,
})
