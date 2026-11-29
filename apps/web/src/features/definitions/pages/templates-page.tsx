import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import { ManagementDrawnPage } from "@/components/layouts/drawn-page"
import { PageBody, PageHeader } from "@/components/layouts/page-header"
import { QueryState } from "@/components/layouts/query-state"
import { useCurrentOrganization } from "@/features/organizations/api/current"

import { messageTemplatesQuery, reminderSettingsQuery } from "../api/queries"
import { useChangedLine } from "../components/labels"
import { ReminderForm } from "../components/reminder-form"
import { TemplateSheet, TemplateTable } from "../components/template-list"

/**
 * Organizasyon › Tanımlar › Şablonlar ve hatırlatmalar: the e-mail texts and
 * the member reminders that use them. No campaign e-mails (reference drawing).
 */
export function TemplatesPage() {
  return (
    <ManagementDrawnPage
      address={{
        group: "organization",
        module: "definitions",
        page: "templates",
      }}
    >
      <Templates />
    </ManagementDrawnPage>
  )
}

function Templates() {
  const { t } = useTranslation(["organization", "nav"])
  const organization = useCurrentOrganization()
  const reminders = useQuery(reminderSettingsQuery(organization.organizationId))
  const templates = useQuery(messageTemplatesQuery(organization.organizationId))
  const changed = useChangedLine()
  const [openId, setOpenId] = useState<string | null>(null)
  const listLabel = t("templates.title")

  return (
    <PageBody>
      <PageHeader
        title={t("nav:organization.definitions.pages.templates")}
        description={t("templates.description")}
      />
      <QueryState query={reminders}>
        {(settings) => (
          <ReminderForm
            settings={settings}
            inPlan={organization.can("reminders")}
            savedLine={changed(settings)}
          />
        )}
      </QueryState>
      <Card className="pb-0">
        <CardHeader>
          <CardTitle>{listLabel}</CardTitle>
          <CardDescription>{t("templates.text")}</CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          <QueryState query={templates}>
            {({ items }) => (
              <TemplateTable
                templates={items}
                label={listLabel}
                onOpen={setOpenId}
              />
            )}
          </QueryState>
        </CardContent>
      </Card>
      <TemplateSheet
        template={templates.data?.items.find((x) => x.id === openId)}
        onClose={() => {
          setOpenId(null)
        }}
      />
    </PageBody>
  )
}
