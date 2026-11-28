import { Link } from "react-aria-components"
import { useTranslation } from "react-i18next"

import { FieldDescription } from "@workspace/ui/components/field"

/** The line under a form that leads back, placed like the blocks' sign-up line. */
export function BackToLogin() {
  const { t } = useTranslation("public-auth")
  return (
    <FieldDescription className="text-center">
      <Link href="/auth/login">{t("back")}</Link>
    </FieldDescription>
  )
}
