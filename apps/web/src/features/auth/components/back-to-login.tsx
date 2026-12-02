import { useTranslation } from "react-i18next"

import { FieldDescription } from "@workspace/ui/components/field"
import { Link } from "@workspace/ui/components/link"

/** The line under a form that leads back, placed like the blocks' sign-up line. */
export function BackToLogin() {
  const { t } = useTranslation("public-auth")
  return (
    <FieldDescription className="text-center">
      <Link href="/auth/login">{t("back")}</Link>
    </FieldDescription>
  )
}
