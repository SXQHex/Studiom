// Reads the data arrays of the target (`docs/target/html/app.js`, ADR-030) and writes them as
// JSON fixtures for the mock layer (ADR-007). The mock seed takes record counts and order from
// this file, so a page drawn from mock data shows as many rows, cards and items as the target.
//
//   node scripts/target/extract-data.ts           writes the fixture
//   node scripts/target/extract-data.ts --check   fails when the fixture is out of date
import { readFileSync } from "node:fs"
import { parseSync, Visitor, type Expression, type Node } from "oxc-parser"

import { root, writeFixture } from "./write-fixture.ts"

const source = `${root}docs/target/html/app.js`
const output = `${root}packages/mocks/src/seed/target/app-data.json`

type Json = string | number | boolean | null | Json[] | { [key: string]: Json }

/** Marks a value the target computes at run time; the fixture keeps its source text. */
class Dynamic {
  readonly text: string
  constructor(text: string) {
    this.text = text
  }
}

const code = readFileSync(source, "utf8")
const lineStarts = [0]
for (let i = 0; i < code.length; i++)
  if (code[i] === "\n") lineStarts.push(i + 1)

function lineOf(offset: number): number {
  let low = 0
  let high = lineStarts.length - 1
  while (low < high) {
    const mid = (low + high + 1) >> 1
    if ((lineStarts[mid] ?? 0) <= offset) low = mid
    else high = mid - 1
  }
  return low + 1
}

function textOf(node: Node): string {
  return code.slice(node.start, node.end)
}

/** Evaluates a literal-only expression; anything else stays as source text. */
function evaluate(node: Expression): Json | Dynamic {
  switch (node.type) {
    case "Literal":
      if (node.value instanceof RegExp || typeof node.value === "bigint")
        return new Dynamic(textOf(node))
      return node.value
    case "TemplateLiteral":
      return node.expressions.length === 0
        ? node.quasis.map((q) => q.value.cooked ?? q.value.raw).join("")
        : new Dynamic(textOf(node))
    case "UnaryExpression": {
      const value = evaluate(node.argument)
      if (node.operator === "-" && typeof value === "number") return -value
      if (node.operator === "!" && typeof value === "number") return !value
      return new Dynamic(textOf(node))
    }
    case "BinaryExpression": {
      if (node.left.type === "PrivateIdentifier")
        return new Dynamic(textOf(node))
      const left = evaluate(node.left)
      const right = evaluate(node.right)
      if (typeof left === "number" && typeof right === "number") {
        if (node.operator === "+") return left + right
        if (node.operator === "-") return left - right
        if (node.operator === "*") return left * right
        if (node.operator === "/") return left / right
      }
      if (
        node.operator === "+" &&
        typeof left === "string" &&
        typeof right === "string"
      )
        return left + right
      return new Dynamic(textOf(node))
    }
    case "ArrayExpression":
      return node.elements.map((element) =>
        element === null || element.type === "SpreadElement"
          ? toJson(new Dynamic(element === null ? "" : textOf(element)))
          : toJson(evaluate(element))
      )
    case "ObjectExpression": {
      const object: { [key: string]: Json } = {}
      for (const property of node.properties) {
        if (property.type === "SpreadElement" || property.computed) continue
        const key =
          property.key.type === "Identifier"
            ? property.key.name
            : property.key.type === "Literal"
              ? String(property.key.value)
              : textOf(property.key)
        object[key] = toJson(evaluate(property.value))
      }
      return object
    }
    default:
      return new Dynamic(textOf(node))
  }
}

function toJson(value: Json | Dynamic): Json {
  return value instanceof Dynamic ? { $expr: value.text } : value
}

interface Entry {
  name: string
  line: number
  value: Json
}

const entries: Entry[] = []
const filled = new Map<
  string,
  { line: number; value: { [key: string]: Json } }
>()
const { program, errors } = parseSync("app.js", code)
if (errors.length > 0)
  throw new Error(`app.js could not be parsed: ${errors[0]?.message}`)

new Visitor({
  VariableDeclarator(declarator) {
    const init = declarator.init
    if (declarator.id.type !== "Identifier" || init === null) return
    if (init.type !== "ArrayExpression" && init.type !== "ObjectExpression")
      return
    const value = toJson(evaluate(init))
    const empty = Array.isArray(value)
      ? value.length === 0
      : typeof value === "object" &&
        value !== null &&
        Object.keys(value).length === 0
    if (empty) return
    entries.push({ name: declarator.id.name, line: lineOf(init.start), value })
  },
  // `AV[1] = mk([...])`: a table the target fills one key at a time, read as an object of
  // the literal each key is given (the helper's first argument).
  AssignmentExpression(assignment) {
    const target = assignment.left
    if (
      target.type !== "MemberExpression" ||
      !target.computed ||
      target.object.type !== "Identifier" ||
      target.property.type !== "Literal"
    )
      return
    const right = assignment.right
    const literal = right.type === "CallExpression" ? right.arguments[0] : right
    if (
      literal === undefined ||
      (literal.type !== "ArrayExpression" &&
        literal.type !== "ObjectExpression")
    )
      return
    const name = target.object.name
    const table = filled.get(name) ?? {
      line: lineOf(assignment.start),
      value: {},
    }
    table.value[String(target.property.value)] = toJson(evaluate(literal))
    filled.set(name, table)
  },
}).visit(program)
for (const [name, { line, value }] of filled)
  entries.push({ name, line, value })

// A name the target uses once is the key; a name it reuses in several pages gets its line.
const uses = new Map<string, number>()
for (const entry of entries)
  uses.set(entry.name, (uses.get(entry.name) ?? 0) + 1)
const fixture: { [key: string]: Json } = {}
for (const entry of entries) {
  const key =
    (uses.get(entry.name) ?? 0) > 1 ? `${entry.name}@${entry.line}` : entry.name
  fixture[key] = { line: entry.line, value: entry.value }
}

writeFixture(
  output,
  { source: "docs/target/html/app.js", data: fixture },
  "pnpm target:data",
  `${Object.keys(fixture).length} data arrays written to ${output}`
)
