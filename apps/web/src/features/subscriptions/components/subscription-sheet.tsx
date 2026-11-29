import type { SubscriptionRow } from "@workspace/contracts/platform"
import { useTranslation } from "react-i18next"

import { Badge } from "@workspace/ui/components/badge"
import { LinkButton } from "@workspace/ui/components/button"
import {
  Sheet,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"

import { usePlatformRole } from "@/features/bindings/api/platform-role"
import { formatDay, formatMoney } from "@/lib/intl"

import { ChangePlan } from "./change-plan"
import { ExtendTrial } from "./extend-trial"
import { statusVariant, useSubscriptionLabels } from "./labels"

/** One subscription in the side panel, with the actions the person's role opens. */
export function SubscriptionSheet({
  row,
  onClose,
}: {
  row: SubscriptionRow | undefined
  onClose: () => void
}) {
  const { t } = useTranslation(["platform", "shell"])
  return (
    <Sheet
      isOpen={row !== undefined}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      closeLabel={t("shell:close")}
      className="sm:max-w-md"
    >
      {row === undefined ? null : <SubscriptionDetail row={row} />}
    </Sheet>
  )
}

function SubscriptionDetail({ row }: { row: SubscriptionRow }) {
  const { t, i18n } = useTranslation("platform")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const labels = useSubscriptionLabels()
  const role = usePlatformRole()
  const { subscription } = row
  const trialing = subscription.status === "trialing"

  const facts = [
    [t("subscriptions.columns.plan"), row.planName],
    [t("subscriptions.columns.cycle"), labels.cycle[subscription.cycle]],
    [
      t("subscriptions.columns.price"),
      `${formatMoney(subscription.price, locale)}${labels.per[subscription.cycle]}`,
    ],
    [t("subscriptions.started"), formatDay(subscription.startedAt, locale)],
    [
      trialing ? t("subscriptions.trialEnds") : t("subscriptions.periodEnds"),
      formatDay(subscription.periodEndsAt, locale),
    ],
  ] as const

  return (
    <>
      <SheetHeader>
        <SheetTitle>{row.organizationName}</SheetTitle>
        <SheetDescription>
          <Badge variant={statusVariant[subscription.status]}>
            {labels.status[subscription.status]}
          </Badge>
        </SheetDescription>
      </SheetHeader>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 px-4 text-sm">
        {facts.map(([term, value]) => (
          <div key={term} className="contents">
            <dt className="text-muted-foreground">{term}</dt>
            <dd className="tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {subscription.status === "past_due" ? (
        <p className="px-4 text-sm text-destructive">
          {t("subscriptions.pastDueText")}
        </p>
      ) : null}
      <SheetFooter>
        {role === "platform_owner" ? (
          <ChangePlan row={row} />
        ) : (
          <p className="text-sm text-muted-foreground">
            {t("subscriptions.ownerOnly")}
          </p>
        )}
        {trialing ? <ExtendTrial row={row} /> : null}
        <LinkButton
          variant="ghost"
          href={`/platform/tenants/organizations/${subscription.organizationId}`}
        >
          {t("subscriptions.openOrganization")}
        </LinkButton>
      </SheetFooter>
    </>
  )
}
