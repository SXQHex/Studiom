import type { Organization } from "@workspace/contracts/organization"

import { Badge } from "@workspace/ui/components/badge"

import { useStatusLabels } from "../api/labels"

const variants = {
  active: "secondary",
  trial: "outline",
  suspended: "destructive",
} as const satisfies Record<Organization["status"], string>

export function StatusBadge({ status }: { status: Organization["status"] }) {
  const labels = useStatusLabels()
  return <Badge variant={variants[status]}>{labels[status]}</Badge>
}
