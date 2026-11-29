import { getRouteApi } from "@tanstack/react-router"

import { AuthLayout } from "@/features/auth/components/auth-layout"
import { LoginForm } from "@/features/auth/components/login-form"
import { SampleUsers } from "@/features/auth/components/sample-users"

const route = getRouteApi("/auth/login")

export function LoginPage() {
  const { invite = "" } = route.useSearch()
  return (
    <AuthLayout>
      <LoginForm invite={invite} />
      {/* Not part of the block: the sample users of mock mode (ADR-007). */}
      <div className="mt-6">
        <SampleUsers invite={invite} />
      </div>
    </AuthLayout>
  )
}
