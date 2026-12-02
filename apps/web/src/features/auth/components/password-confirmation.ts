interface Passwords {
  password: string
  confirmPassword: string
}

/**
 * The check that the second password box repeats the first, for a Zod `refine`:
 * `schema.refine(...passwordsMatch(text))`. The password rules stay the browser's
 * checks on the first box; `mismatch` shows under the second box.
 */
export function passwordsMatch(
  mismatch: string
): [(form: Passwords) => boolean, { path: string[]; message: string }] {
  return [
    (form) => form.password === form.confirmPassword,
    { path: ["confirmPassword"], message: mismatch },
  ]
}
