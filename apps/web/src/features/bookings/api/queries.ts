import { mutationOptions, queryOptions } from "@tanstack/react-query"
import {
  attendanceClose,
  attendanceCorrect,
  attendanceSet,
  attendanceStart,
  bookingsCancel,
  bookingsCreate,
  seriesJoin,
  seriesPreview,
  sessionCandidates,
} from "@workspace/contracts/schedule"
import type { z } from "zod"

import { callOperation } from "@/lib/api/client"

/**
 * Booking actions. Each changes sessions, packages and profiles, so success
 * refreshes every query; refusals carry the rule on `ApiRequestError.reason`.
 */
export const bookMutation = mutationOptions({
  mutationFn: (input: z.input<typeof bookingsCreate.request>) =>
    callOperation(bookingsCreate, input),
  onSuccess: (_data, _input, _result, { client }) => client.invalidateQueries(),
})

/** Eligibility for a course and the full sessions to warn about. */
export function seriesPreviewQuery(
  input: z.input<typeof seriesPreview.request>
) {
  return queryOptions({
    queryKey: ["sessions", "series-preview", input],
    queryFn: () => callOperation(seriesPreview, input),
  })
}

export const joinSeriesMutation = mutationOptions({
  mutationFn: (input: z.input<typeof seriesJoin.request>) =>
    callOperation(seriesJoin, input),
  onSuccess: (_data, _input, _result, { client }) => client.invalidateQueries(),
})

export const cancelBookingMutation = mutationOptions({
  mutationFn: (input: z.input<typeof bookingsCancel.request>) =>
    callOperation(bookingsCancel, input),
  onSuccess: (_data, _input, _result, { client }) => client.invalidateQueries(),
})

export const attendanceMutation = mutationOptions({
  mutationFn: (input: z.input<typeof attendanceSet.request>) =>
    callOperation(attendanceSet, input),
  onSuccess: (_data, _input, _result, { client }) => client.invalidateQueries(),
})

/** "Yoklamayı başlat": opens the attendance before the session starts. */
export const attendanceStartMutation = mutationOptions({
  mutationFn: (input: z.input<typeof attendanceStart.request>) =>
    callOperation(attendanceStart, input),
  onSuccess: (_data, _input, _result, { client }) => client.invalidateQueries(),
})

/** "Yoklamayı kapat": locks the marks and spends the credits. */
export const attendanceCloseMutation = mutationOptions({
  mutationFn: (input: z.input<typeof attendanceClose.request>) =>
    callOperation(attendanceClose, input),
  onSuccess: (_data, _input, _result, { client }) => client.invalidateQueries(),
})

/** "Düzeltmeyi kaydet": changes a closed attendance with a reason. */
export const attendanceCorrectMutation = mutationOptions({
  mutationFn: (input: z.input<typeof attendanceCorrect.request>) =>
    callOperation(attendanceCorrect, input),
  onSuccess: (_data, _input, _result, { client }) => client.invalidateQueries(),
})

/** Members of the center the desk can book into a session or put on its list. */
export function candidatesQuery(
  input: z.input<typeof sessionCandidates.request>
) {
  return queryOptions({
    queryKey: ["sessions", "candidates", input],
    queryFn: () => callOperation(sessionCandidates, input),
  })
}
