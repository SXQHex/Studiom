import { GalleryVerticalEndIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-aria-components"

/**
 * The page of the shadcn `login-02` and `signup-02` blocks. The block's picture
 * (placeholder.svg) is not in the repository yet, so its column is empty.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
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
      <div className="relative hidden bg-muted lg:block" />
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
