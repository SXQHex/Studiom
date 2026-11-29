import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { usePlatformRole } from "@/features/bindings/api/platform-role"

import { platformSettingsQuery } from "../api/settings"
import { SettingsForm } from "../components/settings-form"

/**
 * Platform › Sistem › Ayarlar: the defaults the platform runs with. The whole
 * team reads them; only the platform owner changes them (ADR-003).
 */
export function SettingsPage() {
  const { t } = useTranslation(["platform", "nav"])
  const query = useQuery(platformSettingsQuery)
  const owner = usePlatformRole() === "platform_owner"

  return (
    <PageBody>
      <PageHeader
        title={t("nav:platform.system.pages.settings")}
        description={t("settings.description")}
      />
      <QueryState query={query}>
        {(settings) => <SettingsForm settings={settings} canEdit={owner} />}
      </QueryState>
    </PageBody>
  )
}
