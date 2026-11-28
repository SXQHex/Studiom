import { describe, expect, test } from "vitest"

import { splitFullName } from "./full-name"

describe("full name", () => {
  test("the last word is the family name", () => {
    expect(splitFullName("  Ayşe Nur   Demir ")).toEqual({
      firstName: "Ayşe Nur",
      lastName: "Demir",
    })
  })

  test("one word or nothing is not a full name", () => {
    expect(splitFullName("Ayşe")).toBeNull()
    expect(splitFullName("   ")).toBeNull()
  })
})
