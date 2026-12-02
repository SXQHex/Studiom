import { useTranslation } from "react-i18next"

import type { NavKey } from "@/features/capabilities/api/modules"

/**
 * Menu labels. Every key is spelled out, so the type checker and i18next-cli see it,
 * and a menu entry without a label does not compile.
 */
export function useNavLabel() {
  const { t } = useTranslation("nav")
  const labels: Record<NavKey, string> = {
    "center.today": t("center.today.title"),
    "center.today.today": t("center.today.pages.today"),
    "center.program": t("center.program.title"),
    "center.program.calendar": t("center.program.pages.calendar"),
    "center.program.events": t("center.program.pages.events"),
    "center.program.privateRequests": t("center.program.pages.privateRequests"),
    "center.program.waitlists": t("center.program.pages.waitlists"),
    "center.people": t("center.people.title"),
    "center.people.members": t("center.people.pages.members"),
    "center.people.leads": t("center.people.pages.leads"),
    "center.people.applications": t("center.people.pages.applications"),
    "center.people.inbox": t("center.people.pages.inbox"),
    "center.sales": t("center.sales.title"),
    "center.sales.packagePrices": t("center.sales.pages.packagePrices"),
    "center.sales.sales": t("center.sales.pages.sales"),
    "center.sales.debts": t("center.sales.pages.debts"),
    "center.sales.payroll": t("center.sales.pages.payroll"),
    "center.sales.settlement": t("center.sales.pages.settlement"),
    "center.centers": t("center.centers.title"),
    "center.centers.team": t("center.centers.pages.team"),
    "center.centers.rooms": t("center.centers.pages.rooms"),
    "center.centers.closures": t("center.centers.pages.closures"),
    "center.centers.reports": t("center.centers.pages.reports"),
    "center.centers.audit": t("center.centers.pages.audit"),
    "center.centers.settings": t("center.centers.pages.settings"),
    "organization.definitions": t("organization.definitions.title"),
    "organization.definitions.disciplines": t(
      "organization.definitions.pages.disciplines"
    ),
    "organization.definitions.packages": t(
      "organization.definitions.pages.packages"
    ),
    "organization.definitions.workSchedule": t(
      "organization.definitions.pages.workSchedule"
    ),
    "organization.definitions.templates": t(
      "organization.definitions.pages.templates"
    ),
    "organization.definitions.documents": t(
      "organization.definitions.pages.documents"
    ),
    "organization.definitions.policies": t(
      "organization.definitions.pages.policies"
    ),
    "organization.definitions.automation": t(
      "organization.definitions.pages.automation"
    ),
    "organization.oversight": t("organization.oversight.title"),
    "organization.oversight.exceptions": t(
      "organization.oversight.pages.exceptions"
    ),
    "organization.oversight.people": t("organization.oversight.pages.people"),
    "organization.oversight.calendar": t(
      "organization.oversight.pages.calendar"
    ),
    "organization.oversight.bookings": t(
      "organization.oversight.pages.bookings"
    ),
    "organization.oversight.finance": t("organization.oversight.pages.finance"),
    "organization.oversight.reports": t("organization.oversight.pages.reports"),
    "organization.oversight.audit": t("organization.oversight.pages.audit"),
    "organization.organizations": t("organization.organizations.title"),
    "organization.organizations.overview": t(
      "organization.organizations.pages.overview"
    ),
    "organization.organizations.profile": t(
      "organization.organizations.pages.profile"
    ),
    "organization.organizations.centers": t(
      "organization.organizations.pages.centers"
    ),
    "organization.organizations.applications": t(
      "organization.organizations.pages.applications"
    ),
    "organization.organizations.team": t(
      "organization.organizations.pages.team"
    ),
    "organization.organizations.security": t(
      "organization.organizations.pages.security"
    ),
    "organization.organizations.billing": t(
      "organization.organizations.pages.billing"
    ),
    "organization.organizations.ownership": t(
      "organization.organizations.pages.ownership"
    ),
    "platform.overview": t("platform.overview.title"),
    "platform.overview.overview": t("platform.overview.pages.overview"),
    "platform.tenants": t("platform.tenants.title"),
    "platform.tenants.organizations": t("platform.tenants.pages.organizations"),
    "platform.tenants.trials": t("platform.tenants.pages.trials"),
    "platform.tenants.suspended": t("platform.tenants.pages.suspended"),
    "platform.subscriptions": t("platform.subscriptions.title"),
    "platform.subscriptions.plans": t("platform.subscriptions.pages.plans"),
    "platform.subscriptions.subscriptions": t(
      "platform.subscriptions.pages.subscriptions"
    ),
    "platform.subscriptions.invoices": t(
      "platform.subscriptions.pages.invoices"
    ),
    "platform.support": t("platform.support.title"),
    "platform.support.tickets": t("platform.support.pages.tickets"),
    "platform.support.supportSessions": t(
      "platform.support.pages.supportSessions"
    ),
    "platform.support.announcements": t("platform.support.pages.announcements"),
    "platform.system": t("platform.system.title"),
    "platform.system.team": t("platform.system.pages.team"),
    "platform.system.audit": t("platform.system.pages.audit"),
    "platform.system.settings": t("platform.system.pages.settings"),
    "me.home": t("me.home.title"),
    "me.home.home": t("me.home.pages.home"),
    "me.program": t("me.program.title"),
    "me.program.program": t("me.program.pages.program"),
    "me.requests": t("me.requests.title"),
    "me.requests.requests": t("me.requests.pages.requests"),
    "me.wallet": t("me.wallet.title"),
    "me.wallet.wallet": t("me.wallet.pages.wallet"),
    "me.account": t("me.account.title"),
    "me.account.account": t("me.account.pages.account"),
  }
  const lookup: Partial<Record<string, string>> = {
    ...labels,
    // Detail pages under a menu page, named in the breadcrumb.
    "center.program.sessions": t("center.program.pages.session"),
  }

  return (key: string) => lookup[key] ?? key
}
