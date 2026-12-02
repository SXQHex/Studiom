import { mutationOptions, queryOptions } from "@tanstack/react-query"
import type { Operation } from "@workspace/contracts/operation"
import {
  centerEventsList,
  eventAttendanceClose,
  eventAttendanceCorrect,
  eventAttendanceMark,
  eventAttendanceStart,
  eventCancel,
  eventCandidates,
  eventComplete,
  eventCreate,
  eventDetail,
  eventDutyVerify,
  eventPublish,
  eventRegister,
  eventRegistrationCancel,
  eventRegistrationPay,
  eventUpdate,
} from "@workspace/contracts/schedule"
import type { z } from "zod"

import { ApiRequestError, callOperation } from "@/lib/api/client"

/** The center's events with their places and unpaid fees (target `etkinlikler`). */
export function centerEventsQuery(centerId: string) {
  return queryOptions({
    queryKey: ["events", "center", centerId],
    queryFn: () => callOperation(centerEventsList, { centerId }),
  })
}

/** One event's desk: places, attendance and duties (target `etkinlik`). */
export function eventDetailQuery(eventId: string) {
  return queryOptions({
    queryKey: ["events", "detail", eventId],
    queryFn: () => callOperation(eventDetail, { eventId }),
    // An unknown event will not appear on a second try; say so at once.
    retry: (failures, error) =>
      !(error instanceof ApiRequestError && error.code === "not_found") &&
      failures < 3,
  })
}

/** The center's members the desk can register, with why some cannot join. */
export function eventCandidatesQuery(eventId: string) {
  return queryOptions({
    queryKey: ["events", "candidates", eventId],
    queryFn: () => callOperation(eventCandidates, { eventId }),
  })
}

/**
 * A change on the event desk; the list, the program and the desk all show events,
 * so every view reads again.
 */
function eventChange<Request extends z.ZodType, Response extends z.ZodType>(
  op: Operation<Request, Response>
) {
  return mutationOptions({
    mutationFn: (input: z.input<Request>) => callOperation(op, input),
    onSuccess: (_data, _input, _result, { client }) =>
      client.invalidateQueries(),
  })
}

/** A new event saved as a draft. */
export const createEventMutation = eventChange(eventCreate)
export const updateEventMutation = eventChange(eventUpdate)
export const registerEventMutation = eventChange(eventRegister)
export const payEventPlaceMutation = eventChange(eventRegistrationPay)
export const cancelEventPlaceMutation = eventChange(eventRegistrationCancel)
export const publishEventMutation = eventChange(eventPublish)
export const cancelEventMutation = eventChange(eventCancel)
export const completeEventMutation = eventChange(eventComplete)
export const startEventAttendanceMutation = eventChange(eventAttendanceStart)
export const markEventAttendanceMutation = eventChange(eventAttendanceMark)
export const closeEventAttendanceMutation = eventChange(eventAttendanceClose)
export const correctEventAttendanceMutation = eventChange(
  eventAttendanceCorrect
)
export const verifyEventDutyMutation = eventChange(eventDutyVerify)
