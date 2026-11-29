import type { UseQueryResult } from "@tanstack/react-query"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { LoadingState } from "@workspace/ui/components/loading-state"
import { StateView } from "@workspace/ui/components/state-view"

import { ApiRequestError } from "@/lib/api/client"

/**
 * The loading, error and forbidden states of one query (ADR-007 scenarios); the
 * content once the data is there.
 */
export function QueryState<Data>({
  query,
  children,
}: {
  query: UseQueryResult<Data>
  children: (data: Data) => ReactNode
}) {
  const { t } = useTranslation(["shell", "common"])
  if (query.isPending) return <LoadingState label={t("common:loading.label")} />
  if (query.isError) {
    if (
      query.error instanceof ApiRequestError &&
      query.error.code === "forbidden"
    ) {
      return (
        <StateView
          kind="forbidden"
          title={t("forbiddenTitle")}
          description={t("forbiddenText")}
        />
      )
    }
    return (
      <StateView
        kind="error"
        title={t("common:error.dataTitle")}
        description={t("common:error.description")}
      >
        <Button
          variant="outline"
          onPress={() => {
            void query.refetch()
          }}
        >
          {t("common:error.retry")}
        </Button>
      </StateView>
    )
  }
  return children(query.data)
}
