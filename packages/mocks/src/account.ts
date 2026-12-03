import type { Person } from "@workspace/contracts/person"

/**
 * The e-mail of someone with an account: an account is opened by an e-mail invitation
 * (ADR-004), so only a record a manager entered without one has none.
 */
export function accountEmail(person: Person) {
  if (person.email === null) throw new Error(`${person.id} has no e-mail`)
  return person.email
}
