import { describe, expect, test } from "vitest"

import { numberEnding, timeEnding, wordEnding } from "./tr-suffix"

describe("Turkish endings", () => {
  test("numbers take the ending of their last spoken word", () => {
    expect(numberEnding(8, "accusative")).toBe("'i")
    expect(numberEnding(4, "accusative")).toBe("'ü")
    expect(numberEnding(6, "accusative")).toBe("'yı")
    expect(numberEnding(2, "accusative")).toBe("'yi")
    expect(numberEnding(10, "accusative")).toBe("'u")
    expect(numberEnding(12, "accusative")).toBe("'yi")
    expect(numberEnding(40, "locative")).toBe("'ta")
    expect(numberEnding(3, "locative")).toBe("'te")
  })

  test("a time takes its minutes' ending, or its hour's at :00", () => {
    expect(timeEnding("14:31", "locative")).toBe("'de")
    expect(timeEnding("14:30", "locative")).toBe("'da")
    expect(timeEnding("14:52", "locative")).toBe("'de")
    expect(timeEnding("14:00", "locative")).toBe("'te")
    expect(timeEnding("19:00", "locative")).toBe("'da")
    expect(timeEnding("18:00", "dative")).toBe("'e")
    expect(timeEnding("10:00", "dative")).toBe("'a")
    expect(timeEnding("12:30", "dative")).toBe("'a")
    expect(timeEnding("12:00", "dative")).toBe("'ye")
  })

  test("a word takes the ending of its last letters", () => {
    expect(wordEnding("30 Eki", "locative")).toBe("'de")
    expect(wordEnding("2 Kas", "locative")).toBe("'ta")
    expect(wordEnding("Oca", "locative")).toBe("'da")
  })
})
