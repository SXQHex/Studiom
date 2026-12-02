import { GalleryVerticalEndIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "@workspace/ui/components/link"

/**
 * The page of the shadcn `login-02` and `signup-02` blocks. In place of the block's
 * picture, its column carries a welcome text.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation("public-auth")

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex justify-center gap-2 md:justify-start">
          <Link href="/" className="flex items-center gap-2 font-medium">
            <div className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <GalleryVerticalEndIcon aria-hidden className="size-4" />
            </div>
            Studiom
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-xs">{children}</div>
        </div>
      </div>
      <div className="relative hidden bg-muted lg:block">
        {/* Stays in view: the sign-in page is taller than the window. */}
        <div className="sticky top-0 flex h-svh flex-col items-center justify-center gap-3 p-10 text-center">
          <p className="text-2xl font-bold">{t("welcome.title")}</p>
          <p className="flex max-w-sm flex-col gap-1 text-balance text-muted-foreground">
            <span>{t("welcome.place")}</span>
            <span>{t("welcome.focus")}</span>
            <span>{t("welcome.care")}</span>
          </p>
        </div>
      </div>
    </div>
  )
}

/** The block's form heading, for the steps after sign-up. */
export function AuthHeading({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="text-sm text-balance text-muted-foreground">{hint}</p>
    </div>
  )
}
