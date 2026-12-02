import { useQuery } from "@tanstack/react-query"
import {
  auditModule,
  type AuditEntry,
  type AuditModule,
  type AuditRow,
} from "@workspace/contracts/oversight"
import { useDeferredValue, useState } from "react"
import { useTranslation } from "react-i18next"

import { Status } from "@workspace/ui/components/status"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardFooter } from "@workspace/ui/components/card"
import { StateView } from "@workspace/ui/components/state-view"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import { QueryState } from "@/components/layouts/query-state"
import { useNow } from "@/lib/use-now"

import { auditQuery, sinceDays } from "../api/queries"
import { ChoiceFilter, SearchFilter, Segment } from "./filters"
import {
  periods,
  useOversightLabels,
  usePeriodLabels,
  type Period,
} from "./labels"

const pageSize = 25
type Kind = AuditEntry["kind"] | "all"
type Result = AuditEntry["result"]

/**
 * Denetim (T35): who did what, when and with which binding (ADR-001). The
 * organization's log also holds the access log; a center's log does not.
 * Records cannot be changed or deleted.
 */
export function AuditLog({
  organizationId,
  centerId,
  withAccess,
  label,
}: {
  organizationId: string
  /** Undefined lists every center and the organization's own actions. */
  centerId: string | undefined
  /** The organization's log, with its reads (ADR-003). */
  withAccess: boolean
  label: string
}) {
  const { t } = useTranslation("oversight")
  const labels = useOversightLabels()
  const periodLabel = usePeriodLabels()
  const now = useNow()
  const [kind, setKind] = useState<Kind>("all")
  const [module, setModule] = useState<AuditModule | undefined>()
  const [result, setResult] = useState<Result | undefined>()
  const [period, setPeriod] = useState<Period>(30)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const text = useDeferredValue(search.trim())
  const query = useQuery(
    auditQuery({
      organizationId,
      ...(centerId === undefined ? {} : { centerId }),
      // A center's own log never lists organization reads (ADR-003).
      ...(withAccess ? (kind === "all" ? {} : { kind }) : { kind: "action" }),
      ...(module === undefined ? {} : { module }),
      ...(result === undefined ? {} : { result }),
      ...(text === "" ? {} : { query: text }),
      ...(period === 0 ? {} : { from: sinceDays(now, period) }),
      page,
      pageSize,
    })
  )
  const reset = () => {
    setPage(1)
  }
  const modules = withAccess
    ? auditModule.options
    : auditModule.options.filter((m) => m !== "oversight")
  const kinds: { id: Kind; label: string }[] = [
    { id: "all", label: t("audit.kind.all") },
    { id: "action", label: t("audit.kind.action") },
    { id: "access", label: t("audit.kind.access") },
  ]

  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <SearchFilter
          id="audit-search"
          label={t("filters.search")}
          placeholder={t("audit.searchPlaceholder")}
          value={search}
          onChange={(next) => {
            setSearch(next)
            reset()
          }}
        />
        {withAccess ? (
          <Segment
            label={t("filters.record")}
            value={kind}
            options={kinds}
            onChange={(next) => {
              setKind(next)
              reset()
            }}
          />
        ) : null}
        <ChoiceFilter
          label={t("filters.module")}
          all={t("filters.allModules")}
          value={module}
          options={modules.map((id) => ({ id, label: labels.module[id] }))}
          onChange={(next) => {
            setModule(next)
            reset()
          }}
        />
        <ChoiceFilter
          label={t("filters.result")}
          all={t("filters.allResults")}
          value={result}
          options={(["ok", "failed", "denied"] as const).map((id) => ({
            id,
            label: labels.result[id],
          }))}
          onChange={(next) => {
            setResult(next)
            reset()
          }}
        />
        <Segment
          label={t("filters.period")}
          value={period}
          options={periods.map((id) => ({ id, label: periodLabel[id] }))}
          onChange={(next) => {
            setPeriod(next)
            reset()
          }}
        />
      </div>
      <Card className="py-0">
        <CardContent className="px-0">
          <QueryState query={query}>
            {({ items, total }) => (
              <>
                <AuditTable
                  rows={items}
                  label={label}
                  showCenter={centerId === undefined}
                />
                <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t py-3">
                  <Status className="block text-sm text-muted-foreground tabular-nums">
                    {t("audit.count", { count: total })}
                  </Status>
                  <span className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      isDisabled={page === 1}
                      onPress={() => {
                        setPage(page - 1)
                      }}
                    >
                      {t("audit.previous")}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      isDisabled={page * pageSize >= total}
                      onPress={() => {
                        setPage(page + 1)
                      }}
                    >
                      {t("audit.next")}
                    </Button>
                  </span>
                </CardFooter>
              </>
            )}
          </QueryState>
        </CardContent>
      </Card>
    </>
  )
}

function AuditTable({
  rows,
  label,
  showCenter,
}: {
  rows: readonly AuditRow[]
  label: string
  showCenter: boolean
}) {
  const { t, i18n } = useTranslation("oversight")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const labels = useOversightLabels()
  const when = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })
  const resultVariant = {
    ok: "secondary",
    failed: "outline",
    denied: "destructive",
  } as const

  return (
    <Table aria-label={label} className="min-w-[52rem]">
      <TableHeader>
        <TableHead>{t("audit.columns.at")}</TableHead>
        <TableHead>{t("audit.columns.actor")}</TableHead>
        <TableHead isRowHeader>{t("audit.columns.action")}</TableHead>
        <TableHead>{t("audit.columns.target")}</TableHead>
        <TableHead>{t("audit.columns.result")}</TableHead>
      </TableHeader>
      <TableBody
        items={rows}
        renderEmptyState={() => (
          <StateView kind="empty" title={t("audit.empty")} />
        )}
      >
        {(row) => (
          <TableRow id={row.id}>
            <TableCell className="tabular-nums">
              {when.format(new Date(row.at))}
            </TableCell>
            <TableCell>
              <div className="flex flex-col">
                <span className="font-medium">{row.actorName}</span>
                <span className="text-muted-foreground">
                  {t("audit.binding", {
                    role: labels.role[row.actorRole],
                    scope: row.actorScopeName,
                  })}
                </span>
              </div>
            </TableCell>
            <TableCell>
              <div className="flex flex-col items-start gap-1">
                <span className="font-medium">{labels.action[row.action]}</span>
                <span className="flex flex-wrap gap-1">
                  {row.kind === "access" ? (
                    <Badge variant="outline">{t("audit.kind.access")}</Badge>
                  ) : null}
                  {row.selfAssigned ? (
                    <Badge variant="outline">{t("audit.selfAssigned")}</Badge>
                  ) : null}
                </span>
              </div>
            </TableCell>
            <TableCell>
              <div className="flex max-w-80 flex-col whitespace-normal">
                <span>{row.target}</span>
                {showCenter && row.centerName !== null ? (
                  <span className="text-muted-foreground">
                    {row.centerName}
                  </span>
                ) : null}
                {row.detail === null ? null : (
                  <span className="text-muted-foreground">{row.detail}</span>
                )}
              </div>
            </TableCell>
            <TableCell>
              <Badge variant={resultVariant[row.result]}>
                {labels.result[row.result]}
              </Badge>
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}
