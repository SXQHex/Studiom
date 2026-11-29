import { describe, expect, test } from "vitest"

import { filterFaq } from "./faq"

const groups = [
  {
    id: "account",
    title: "Hesap",
    items: [
      { question: "Koyu temaya nasıl geçerim?", answer: "Tema düğmesi." },
      { question: "İki adım", answer: "Kod ister." },
    ],
  },
  {
    id: "support",
    title: "Destek",
    items: [{ question: "Destek", answer: "E-posta." }],
  },
]

describe("filterFaq", () => {
  test("keeps everything for an empty search", () => {
    expect(filterFaq(groups, "  ", "tr")).toEqual(groups)
  })

  test("needs every word, in the question or the answer", () => {
    expect(filterFaq(groups, "tema düğmesi", "tr")).toEqual([
      { id: "account", title: "Hesap", items: [groups[0]?.items[0]] },
    ])
  })

  test("folds case the Turkish way", () => {
    expect(filterFaq(groups, "İKİ", "tr")[0]?.items).toHaveLength(1)
  })

  test("drops a group with nothing left", () => {
    expect(filterFaq(groups, "e-posta", "tr").map((g) => g.title)).toEqual([
      "Destek",
    ])
  })
})
