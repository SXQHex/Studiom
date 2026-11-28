import type { ReactNode } from "react"

import { FieldGroup } from "@workspace/ui/components/field"

import { AuthHeading } from "./auth-layout"

/** A step without inputs, built like the blocks' forms: heading, then its actions. */
export function AuthMessage({
  title,
  hint,
  children,
}: {
  title: string
  hint: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-6">
      <FieldGroup>
        <AuthHeading title={title} hint={hint} />
        {children}
      </FieldGroup>
    </div>
  )
}
