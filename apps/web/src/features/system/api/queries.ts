import { queryOptions } from "@tanstack/react-query"
import {
  platformAuditList,
  type PlatformAuditAction,
} from "@workspace/contracts/platform"

import { callOperation } from "@/lib/api/client"

/** The platform audit log, newest first; one action or all of them. */
export function platformAuditQuery(action?: PlatformAuditAction) {
  return queryOptions({
    queryKey: ["platformAudit", action ?? "all"],
    queryFn: () =>
      callOperation(platformAuditList, action === undefined ? {} : { action }),
  })
}
