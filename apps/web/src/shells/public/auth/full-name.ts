/**
 * The block asks for one full name; a person record keeps two parts. The last word
 * is the family name. Null when there are fewer than two words.
 */
export function splitFullName(value: string) {
  const words = value.trim().split(/\s+/)
  const lastName = words.pop()
  if (!lastName || words.length === 0) return null
  return { firstName: words.join(" "), lastName }
}
