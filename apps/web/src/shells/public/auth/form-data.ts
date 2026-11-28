/** A text value of a submitted form; empty when the field is missing. */
export function textOf(form: FormData, name: string) {
  const value = form.get(name)
  return typeof value === "string" ? value : ""
}
