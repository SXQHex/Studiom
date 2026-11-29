import { queryOptions } from "@tanstack/react-query"
import { financeOverviewGet } from "@workspace/contracts/oversight"
import type { z } from "zod"

import { callOperation } from "@/lib/api/client"

/** A center's payments and open debts for Gözetim › Finans, read-only (T34). */
export function financeOverviewQuery(
  input: z.input<typeof financeOverviewGet.request>
) {
  return queryOptions({
    queryKey: ["finance", "overview", input],
    queryFn: () => callOperation(financeOverviewGet, input),
  })
}
