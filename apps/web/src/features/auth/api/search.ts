/** A text search parameter of an auth link; empty when it is missing. */
export function searchText(search: Record<string, unknown>, key: string) {
  const value = search[key]
  return typeof value === "string" ? value : ""
}
