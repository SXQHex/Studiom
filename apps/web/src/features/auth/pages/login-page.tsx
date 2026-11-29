import { AuthLayout } from "@/features/auth/components/auth-layout"
import { LoginForm } from "@/features/auth/components/login-form"
import { SampleUsers } from "@/features/auth/components/sample-users"

export function LoginPage() {
  return (
    <AuthLayout>
      <LoginForm />
      {/* Not part of the block: the sample users of mock mode (ADR-007). */}
      <div className="mt-6">
        <SampleUsers />
      </div>
    </AuthLayout>
  )
}
