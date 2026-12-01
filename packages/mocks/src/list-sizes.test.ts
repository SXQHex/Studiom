import { afterEach, describe, expect, it } from "vitest"

import { sizeList, setListSizes } from "./list-sizes"

const answer = {
  items: [{ id: "a" }, { id: "b" }, { id: "c" }],
  total: 3,
}

describe("sizeList", () => {
  afterEach(() => {
    setListSizes(() => null)
  })

  it("leaves every answer as it is without sizes", () => {
    expect(sizeList("people_list_v1", answer)).toBe(answer)
  })

  it("cuts a list to its size", () => {
    setListSizes((op) => (op === "people_list_v1" ? 2 : null))
    expect(sizeList("people_list_v1", answer)).toEqual({
      items: [{ id: "a" }, { id: "b" }],
      total: 2,
    })
    expect(sizeList("other_v1", answer)).toBe(answer)
  })

  it("pads a list with copies that keep ids unique", () => {
    setListSizes(() => 5)
    expect(sizeList("people_list_v1", answer)).toEqual({
      items: [
        { id: "a" },
        { id: "b" },
        { id: "c" },
        { id: "a~1" },
        { id: "b~1" },
      ],
      total: 5,
    })
  })

  it("leaves answers that are not lists, and empty lists, as they are", () => {
    setListSizes(() => 4)
    const record = { id: "a" }
    const empty = { items: [], total: 0 }
    expect(sizeList("x", record)).toBe(record)
    expect(sizeList("x", empty)).toBe(empty)
  })
})
