import { CalendarDaysIcon, UsersIcon, WalletIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { LinkButton } from "@workspace/ui/components/button"

/**
 * The two column frame of the sign-in screens, from the shadcn `login-02` block.
 * The side panel carries the prototype's text instead of the block's picture.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation("public-auth")
  const points = [
    { Icon: CalendarDaysIcon, text: t("panel.schedule") },
    { Icon: WalletIcon, text: t("panel.money") },
    { Icon: UsersIcon, text: t("panel.members") },
  ]

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex justify-center md:justify-start">
          <LinkButton href="/" variant="ghost">
            Studiom
          </LinkButton>
        </div>
        <main className="flex flex-1 items-center justify-center">
          <div className="flex w-full max-w-xs flex-col gap-6">{children}</div>
        </main>
      </div>
      {/* Stays in view while a long form column scrolls. */}
      <aside className="sticky top-0 hidden h-svh flex-col justify-center gap-5 border-s bg-muted p-12 lg:flex">
        <p className="max-w-sm text-2xl font-semibold tracking-tight text-balance">
          {t("panel.headline")}
        </p>
        <ul className="flex max-w-sm flex-col gap-3 text-muted-foreground">
          {points.map(({ Icon, text }) => (
            <li key={text} className="flex gap-3">
              <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
              {text}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}

export function AuthHeading({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="text-sm text-balance text-muted-foreground">{hint}</p>
    </div>
  )
}
