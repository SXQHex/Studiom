import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"

/** Google sign-in is drawn now and works once there is a backend. */
export function GoogleButton() {
  const { t } = useTranslation("public-auth")
  const [asked, setAsked] = useState(false)

  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="outline"
        onPress={() => {
          setAsked(true)
        }}
      >
        {t("google")}
      </Button>
      <output className="text-center text-sm text-muted-foreground">
        {asked ? t("googleUnavailable") : null}
      </output>
    </div>
  )
}
