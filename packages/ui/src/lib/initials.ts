/** The first letters of the first and last word of a name: "Selin Koç" → "SK". */
export function initialsOf(name: string, locale?: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const first = words[0]?.[0] ?? ""
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? "") : ""
  return `${first}${last}`.toLocaleUpperCase(locale)
}
