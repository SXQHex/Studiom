/**
 * Test-only list sizes (ADR-007, ADR-030). The fidelity suite opens a page with as many rows,
 * cards and items as its target shows; it names the size of each list operation and the mock
 * answers with that many records. Without sizes, nothing changes: the app's normal mock data
 * stays as it is.
 */
type ListSizes = (operation: string) => number | null

let sizeOf: ListSizes = () => null

/** Installs where the sizes come from; the browser reads them from the tab's storage. */
export function setListSizes(read: ListSizes) {
  sizeOf = read
}

function isList(
  value: unknown
): value is { items: readonly unknown[]; total: number } {
  return (
    typeof value === "object" &&
    value !== null &&
    "items" in value &&
    Array.isArray(value.items) &&
    "total" in value &&
    typeof value.total === "number"
  )
}

/** A copy of a record with its own id, so a padded list keeps every key unique. */
function copyOf(record: unknown, round: number): unknown {
  if (typeof record !== "object" || record === null || !("id" in record))
    return record
  return { ...record, id: `${String(record.id)}~${round}` }
}

/**
 * Cuts or pads one list answer to the size set for its operation. Padding repeats the
 * records in order; text is not compared, only how many there are.
 */
export function sizeList(operation: string, result: unknown): unknown {
  const size = sizeOf(operation)
  if (size === null || !isList(result) || result.items.length === 0)
    return result
  const items = Array.from({ length: size }, (_, index) => {
    const round = Math.floor(index / result.items.length)
    const record = result.items[index % result.items.length]
    return round === 0 ? record : copyOf(record, round)
  })
  return { ...result, items, total: size }
}
