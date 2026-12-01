// Counts what each target page shows (ADR-030) and writes the counts as the test-only fixture
// of the fidelity suite (`apps/web/e2e/fidelity/`). A page's lines come from the page map
// (`docs/target/page-map.md`); the counts come from two places:
//
// - `arrays`: the target's data arrays (`app-data.json`, written by `pnpm target:data`) whose
//   declaration falls inside the page's `app.js` lines. A page that renders rows from an
//   array shows as many rows as the array has records.
// - `markup`: rows, cards and list items written by hand in the page's `index.html` lines.
//
// The fidelity suite sizes the app's mock lists to these counts, so a page and its target show
// the same number of rows, cards and items. The app's normal mock is not changed.
//
//   node scripts/target/extract-counts.ts           writes the fixture
//   node scripts/target/extract-counts.ts --check   fails when the fixture is out of date
import { readFileSync } from "node:fs"

import { root, writeFixture } from "./write-fixture.ts"

const pageMap = `${root}docs/target/page-map.md`
const html = `${root}docs/target/html/index.html`
const appData = `${root}packages/mocks/src/seed/target/app-data.json`
const output = `${root}apps/web/e2e/fidelity/target-counts.json`

type Range = [number, number]

interface ViewLines {
  html: Range[]
  js: Range[]
}

/** `169–200, 651–657` → ranges; a dash alone means no lines. */
function rangesOf(text: string): Range[] {
  const ranges: Range[] = []
  for (const match of text.matchAll(/(\d+)(?:\s*[–-]\s*(\d+))?/g)) {
    const from = Number(match[1])
    ranges.push([from, match[2] === undefined ? from : Number(match[2])])
  }
  return ranges
}

/** Reads every page row of the page map: a `data-view` with its `html` and `js` lines. */
function readPageMap(): Map<string, ViewLines> {
  const views = new Map<string, ViewLines>()
  let columns: string[] = []
  for (const line of readFileSync(pageMap, "utf8").split("\n")) {
    if (!line.startsWith("|")) {
      columns = []
      continue
    }
    const cells = line
      .slice(1, -1)
      .split("|")
      .map((cell) => cell.trim())
    if (columns.length === 0) {
      columns = cells
      continue
    }
    // Only page tables: they have an address column and the target's lines.
    const viewAt = columns.indexOf("`data-view`")
    const linesAt = columns.indexOf("Hedef satırları")
    if (viewAt < 0 || linesAt < 0 || !columns.includes("Adres")) continue
    const view = /^`([a-z0-9-]+)`$/.exec(cells[viewAt] ?? "")?.[1]
    const lines = cells[linesAt] ?? ""
    if (view === undefined || views.has(view)) continue
    const [htmlPart = "", jsPart = ""] = lines.split(";")
    views.set(view, {
      html: rangesOf(htmlPart.replace(/^\s*html/, "")),
      js: rangesOf(jsPart.replace(/^\s*js/, "")),
    })
  }
  return views
}

function within(line: number, ranges: Range[]) {
  return ranges.some(([from, to]) => line >= from && line <= to)
}

/** Records of each data array declared inside the page's script lines. */
function arraysOf(
  data: Record<string, { line: number; value: unknown }>,
  lines: ViewLines
) {
  const counts: Record<string, number> = {}
  for (const [key, entry] of Object.entries(data)) {
    if (!within(entry.line, lines.js)) continue
    const { value } = entry
    counts[key] = Array.isArray(value)
      ? value.length
      : typeof value === "object" && value !== null
        ? Object.keys(value).length
        : 0
  }
  return counts
}

/** Rows, cards and list items written by hand in the page's markup lines. */
function markupOf(source: string[], lines: ViewLines) {
  const text = lines.html
    .map(([from, to]) => source.slice(from - 1, to).join("\n"))
    .join("\n")
  const body = text.replaceAll(/<thead[\s\S]*?<\/thead>/g, "")
  return {
    rows: body.match(/<tr\b/g)?.length ?? 0,
    cards: text.match(/class="(?:[^"]*\s)?card(?:\s[^"]*)?"/g)?.length ?? 0,
    listItems: text.match(/<li\b/g)?.length ?? 0,
  }
}

/** The data arrays of `app-data.json`, each with the line it is declared on. */
function readArrays(): Record<string, { line: number; value: unknown }> {
  const parsed: unknown = JSON.parse(readFileSync(appData, "utf8"))
  const data =
    typeof parsed === "object" && parsed !== null && "data" in parsed
      ? parsed.data
      : null
  if (typeof data !== "object" || data === null)
    throw new Error(`${appData} has no data arrays`)
  const arrays: Record<string, { line: number; value: unknown }> = {}
  const entries: [string, unknown][] = Object.entries(data)
  for (const [key, entry] of entries) {
    if (
      typeof entry === "object" &&
      entry !== null &&
      "line" in entry &&
      typeof entry.line === "number" &&
      "value" in entry
    )
      arrays[key] = { line: entry.line, value: entry.value }
  }
  return arrays
}

const data = readArrays()
const markup = readFileSync(html, "utf8").split("\n")
const views: Record<string, unknown> = {}
for (const [view, lines] of readPageMap())
  views[view] = {
    html: lines.html,
    js: lines.js,
    arrays: arraysOf(data, lines),
    markup: markupOf(markup, lines),
  }

writeFixture(
  output,
  { source: "docs/target/page-map.md", views },
  "pnpm target:counts",
  `${Object.keys(views).length} target pages counted in ${output}`
)
