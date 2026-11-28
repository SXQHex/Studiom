import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import { StateView } from "@workspace/ui/components/state-view"

/** The data of an auth step could not be read. */
export function LoadError({ retry }: { retry: () => void }) {
  const { t } = useTranslation("common")
  return (
    <StateView
      kind="error"
      headingLevel={1}
      title={t("error.dataTitle")}
      description={t("error.description")}
    >
      <Button onPress={retry}>{t("error.retry")}</Button>
    </StateView>
  )
}
