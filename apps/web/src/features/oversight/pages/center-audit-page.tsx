import { useTranslation } from "react-i18next"

import type { CenterScope } from "@/components/layouts/center-route"
import { PageBody, PageHeader } from "@/components/layouts/page-header"

import { AuditLog } from "../components/audit-log"

/** Merkez › Merkez › Denetim (T35): this center's own log, without reads. */
export function CenterAuditPage({ scope }: { scope: CenterScope }) {
  const { t } = useTranslation(["oversight", "nav"])
  const title = t("nav:center.centers.pages.audit")
  return (
    <PageBody>
      <PageHeader title={title} description={t("audit.centerDescription")} />
      <AuditLog
        organizationId={scope.organizationId}
        centerId={scope.center.id}
        withAccess={false}
        label={title}
      />
    </PageBody>
  )
}
