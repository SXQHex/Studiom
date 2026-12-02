// Every control is shadcn on react-aria (ADR-025, proposals S24): the browser's own date,
// time, number and search boxes, selects and details elements never come back.
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

const roots = ["apps/web/src", "packages/ui/src"]
const banned: readonly [RegExp, string][] = [
  [
    /type=["'{`]+(date|time|datetime-local|month|week|number|search)\b/,
    "a native date, time, number or search box",
  ],
  [/<select\b/, "a native select"],
  [/<details\b/, "a native details element"],
  [/native-select/, "shadcn native-select"],
]

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return files(path)
    return /\.tsx?$/.test(entry.name) && !entry.name.endsWith(".d.ts")
      ? [path]
      : []
  })
}

const found = roots.flatMap(files).flatMap((path) =>
  readFileSync(path, "utf8")
    .split("\n")
    .flatMap((line, index) =>
      banned
        .filter(([pattern]) => pattern.test(line))
        .map(([, what]) => `${path}:${String(index + 1)}: ${what}`)
    )
)

if (found.length > 0) {
  console.error(
    `native-controls: use the react-aria component instead (ADR-025, S24).\n${found.join("\n")}`
  )
  process.exit(1)
}
