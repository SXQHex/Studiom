import type { Locator } from "@playwright/test"

/**
 * The structure of a page, without its text (ADR-030): how many of each role it has, how many
 * columns each table has, and where each region sits. The app's data is mock data in several
 * languages, so text is never compared; the shape around it is.
 */
export interface Structure {
  /** Role counts; headings carry their level, `heading[level=2]`. */
  roles: Record<string, number>
  /** Column count of each table, in page order. */
  tables: number[]
}

/** Roles whose number on a page is part of its structure. */
const countedRoles = new Set([
  "banner",
  "complementary",
  "navigation",
  "region",
  "form",
  "search",
  "dialog",
  "heading",
  "tablist",
  "tab",
  "tabpanel",
  "table",
  "columnheader",
  "row",
  "button",
  "link",
  "textbox",
  "searchbox",
  "combobox",
  "listbox",
  "checkbox",
  "radio",
  "radiogroup",
  "switch",
  "slider",
  "spinbutton",
  "progressbar",
  "meter",
  "list",
  "listitem",
  "status",
  "alert",
])

/**
 * A react-aria table is a `grid`; it lays out and reads the same as the target's `table`, so
 * the two count as one role.
 */
const sameRole: Record<string, string> = { grid: "table", gridcell: "cell" }

/** One accessibility-tree line of `locator.ariaSnapshot()`: `- role "name" [attr]:`. */
const linePattern = /^(\s*)- ['"]?([a-z]+)\b(.*)$/

/** Reads the role counts and table columns out of an aria snapshot. */
function structureOf(snapshot: string): Structure {
  const roles: Record<string, number> = {}
  const tables: number[] = []
  /** Indent of each table still open, with its index in `tables`. */
  const open: { indent: number; index: number }[] = []
  for (const line of snapshot.split("\n")) {
    const match = linePattern.exec(line)
    if (!match) continue
    const indent = match[1]?.length ?? 0
    const raw = match[2] ?? ""
    const role = sameRole[raw] ?? raw
    while ((open.at(-1)?.indent ?? -1) >= indent) open.pop()
    if (role === "table") {
      open.push({ indent, index: tables.length })
      tables.push(0)
    }
    const table = open.at(-1)
    if (role === "columnheader" && table)
      tables[table.index] = (tables[table.index] ?? 0) + 1
    if (!countedRoles.has(role)) continue
    const level = /\[level=(\d)\]/.exec(match[3] ?? "")?.[1]
    const key = role === "heading" && level ? `heading[level=${level}]` : role
    roles[key] = (roles[key] ?? 0) + 1
  }
  return { roles, tables }
}

/**
 * The app draws every control with react-aria (ADR-025), the target with the browser's own
 * elements. A react-aria Select's trigger is a `button` that opens a listbox; the target's
 * `select` is a `combobox`. Both are the same control, so the trigger counts as a combobox.
 */
async function controlsAsTarget(
  root: Locator,
  structure: Structure
): Promise<Structure> {
  const selects = await root
    .locator('[data-slot="select-trigger"]')
    .filter({ visible: true })
    .count()
  if (selects === 0) return structure
  const roles = { ...structure.roles }
  const buttons = (roles["button"] ?? 0) - selects
  if (buttons > 0) roles["button"] = buttons
  else delete roles["button"]
  roles["combobox"] = (roles["combobox"] ?? 0) + selects
  return { ...structure, roles }
}

/**
 * Reads a page body's structure from the browser's accessibility tree. A part named in
 * `without` is left out: its roles are taken off the counts and its tables off the list.
 */
export async function readStructure(
  root: Locator,
  without?: Locator
): Promise<Structure> {
  const whole = await controlsAsTarget(
    root,
    structureOf(await root.ariaSnapshot())
  )
  if (!without || (await without.count()) === 0) return whole
  const part = await controlsAsTarget(
    without.first(),
    structureOf(await without.first().ariaSnapshot())
  )
  const roles = { ...whole.roles }
  for (const [role, count] of Object.entries(part.roles)) {
    const left = (roles[role] ?? 0) - count
    if (left > 0) roles[role] = left
    else delete roles[role]
  }
  const tables = [...whole.tables]
  const start = tables.findIndex((_, index) =>
    part.tables.every((columns, offset) => tables[index + offset] === columns)
  )
  if (part.tables.length > 0 && start !== -1)
    tables.splice(start, part.tables.length)
  return { roles, tables }
}

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Where each visible match of a region sits, relative to the page frame. The frame is the
 * page column next to the side panel, which ADR-030 leaves out of the comparison.
 */
export async function readBoxes(
  frame: Locator,
  region: Locator
): Promise<Box[]> {
  const origin = await frame.boundingBox()
  if (!origin) throw new Error("The page frame is not visible")
  const matches = await region.filter({ visible: true }).all()
  const boxes = await Promise.all(matches.map((match) => match.boundingBox()))
  return boxes.flatMap((box) =>
    box
      ? [
          {
            x: box.x - origin.x,
            y: box.y - origin.y,
            width: box.width,
            height: box.height,
          },
        ]
      : []
  )
}

/** Lines naming every box of the app that is further than `tolerance` px from the target's. */
export function boxDifferences(
  name: string,
  target: Box[],
  app: Box[],
  tolerance: number
): string[] {
  if (target.length !== app.length)
    return [`${name}: target has ${target.length}, app has ${app.length}`]
  const lines: string[] = []
  target.forEach((want, index) => {
    const got = app[index]
    if (!got) return
    const off = (["x", "y", "width", "height"] as const).filter(
      (side) => Math.abs(want[side] - got[side]) > tolerance
    )
    if (off.length === 0) return
    const show = (box: Box) =>
      off.map((side) => `${side} ${Math.round(box[side])}`).join(", ")
    lines.push(`${name} #${index + 1}: target ${show(want)}; app ${show(got)}`)
  })
  return lines
}
