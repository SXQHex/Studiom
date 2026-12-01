// Writes a JSON fixture read from the target (ADR-030) the way oxfmt prints it, or with
// `--check` fails when the committed file is out of date. Shared by the `target:*` scripts.
import { execFileSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

export const root = fileURLToPath(new URL("../../", import.meta.url))

export function writeFixture(
  output: string,
  content: unknown,
  command: string,
  summary: string
) {
  // Written the way oxfmt prints it, so the format check and `--check` agree.
  const json = execFileSync(
    `${root}node_modules/.bin/oxfmt`,
    [`--stdin-filepath=${output}`],
    { input: JSON.stringify(content), encoding: "utf8" }
  )
  if (process.argv.includes("--check")) {
    let current = ""
    try {
      current = readFileSync(output, "utf8")
    } catch {
      // A missing fixture is out of date.
    }
    if (current !== json) {
      console.error(
        `${output} is out of date: run \`${command}\` and commit the result.`
      )
      process.exit(1)
    }
  } else {
    writeFileSync(output, json)
    console.log(summary)
  }
}
