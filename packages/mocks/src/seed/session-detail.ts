import { id, utcDateTime } from "@workspace/contracts/primitives"
import { danceRole, sessionAttendance } from "@workspace/contracts/schedule"
import { z } from "zod"

/**
 * Mock-only records behind Seans detayı (target `seans`) that the contract only shows
 * derived: the outcome of a waiting list offer, a booking past the capacity and the dance
 * category a member books with.
 */
export const waitlistOutcome = z.object({
  bookingId: id,
  outcome: z.enum(["accepted", "declined", "expired", "removed"]),
  joinedAt: utcDateTime,
  resolvedAt: utcDateTime,
})
export type WaitlistOutcome = z.infer<typeof waitlistOutcome>

/** A booking a manager made past the capacity, with the reason written (ADR-021). */
export const overbooking = z.object({
  bookingId: id,
  reason: z.string().min(1),
})
export type Overbooking = z.infer<typeof overbooking>

/** The category a member dances in (Erkek, Kadın); role-balanced bookings use it. */
export const personRole = z.object({ personId: id, role: danceRole })
export type PersonRole = z.infer<typeof personRole>

/** The attendance of one session, once it was started by hand, closed or corrected. */
export const attendanceRecord = sessionAttendance.extend({ sessionId: id })
export type AttendanceRecord = z.infer<typeof attendanceRecord>
