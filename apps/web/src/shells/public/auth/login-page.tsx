import { AuthLayout } from "./auth-layout"
import { LoginForm } from "./login-form"
import { SampleUsers } from "./sample-users"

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
