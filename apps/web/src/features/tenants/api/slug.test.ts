import { expect, test } from "vitest"

import { slugOf } from "./slug"

test("a name becomes an address", () => {
  expect(slugOf("Akış Pilates")).toBe("akis-pilates")
  expect(slugOf("  Salsa Sokağı & Çay Evi ")).toBe("salsa-sokagi-cay-evi")
  expect(slugOf("İpek Dans Stüdyosu 2")).toBe("ipek-dans-studyosu-2")
  expect(slugOf("Café Élan")).toBe("cafe-elan")
})
