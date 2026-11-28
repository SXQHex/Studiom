import { AuthLayout } from "./auth-layout"
import { LoginForm } from "./login-form"
import { SampleUsers } from "./sample-users"

export function LoginPage() {
  return (
    <AuthLayout>
      <LoginForm />
      <SampleUsers />
    </AuthLayout>
  )
}
