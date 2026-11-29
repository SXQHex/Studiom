import { keepPreviousData, queryOptions } from "@tanstack/react-query"
import {
  auditList,
  exceptionRowsList,
  reportGet,
} from "@workspace/contracts/oversight"
import type { z } from "zod"

import { callOperation } from "@/lib/api/client"

/** The cache key is organization + page + center (ADR-002). */
export function exceptionRowsQuery(
  filter: z.input<typeof exceptionRowsList.request>
) {
  return queryOptions({
    queryKey: ["oversight", "exceptions", filter],
    queryFn: () => callOperation(exceptionRowsList, filter),
    placeholderData: keepPreviousData,
  })
}

export function auditQuery(filter: z.input<typeof auditList.request>) {
  return queryOptions({
    queryKey: ["oversight", "audit", filter],
    queryFn: () => callOperation(auditList, filter),
    placeholderData: keepPreviousData,
  })
}

export function reportQuery(input: z.input<typeof reportGet.request>) {
  return queryOptions({
    queryKey: ["oversight", "report", input],
    queryFn: () => callOperation(reportGet, input),
    placeholderData: keepPreviousData,
  })
}

const dayMs = 86_400_000

/** The start of the UTC day `days` ago, so the cache key holds for a day. */
export function sinceDays(now: Date, days: number): string {
  const day = Math.floor(now.getTime() / dayMs) * dayMs
  return new Date(day - days * dayMs).toISOString()
}
