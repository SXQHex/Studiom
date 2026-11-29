import { textOf } from "./form-data"

/** The input that must repeat the password, to give it its own validity message. */
const confirmationOf = (form: HTMLFormElement) => {
  const input = form.elements.namedItem("confirmPassword")
  return input instanceof HTMLInputElement ? input : null
}

/** Call on every input: an old mismatch message must not block the next submit. */
export function clearConfirmationError(form: HTMLFormElement) {
  confirmationOf(form)?.setCustomValidity("")
}

/** False, with the browser's message on the second field, when the two differ. */
export function passwordsMatch(form: HTMLFormElement, message: string) {
  const data = new FormData(form)
  if (textOf(data, "password") === textOf(data, "confirmPassword")) return true
  const confirmation = confirmationOf(form)
  confirmation?.setCustomValidity(message)
  confirmation?.reportValidity()
  return false
}
