// Every component is shadcn/ui on react-aria (ADR-025). FullCalendar is the one
// exception. The rule is checked by what is allowed, never by naming what is not:
//
// - apps/web draws only intrinsic elements that carry no behaviour (text, lists,
//   sections, pictures). Forms, fields, buttons, links, labels, fieldsets and
//   outputs come from @workspace/ui.
// - apps/web imports only the modules listed below; react-aria-components and any
//   other component library (Base UI, Radix, ...) stay out.
// - packages/ui builds its components only on react-aria-components and the
//   styling helpers listed below.
// - Neither package lists a dependency outside these lists.
// - No component is the browser's own date, time, number or search box.
import { readdirSync, readFileSync } from "node:fs"
import { join, relative } from "node:path"
import { parseSync, Visitor } from "oxc-parser"

interface Area {
  /** Folder of the source files. */
  src: string
  /** package.json whose dependencies are checked. */
  manifest: string
  /** Allowed module specifiers: exact names, or prefixes ending in "/". */
  modules: readonly string[]
  /** Modules allowed only under these folders (relative to `src`). */
  scoped?: Readonly<Record<string, readonly string[]>>
  /** Intrinsic JSX elements allowed; undefined allows every element. */
  elements?: ReadonlySet<string>
}

const testModules = ["vitest", "@testing-library/"]

const web: Area = {
  src: "apps/web/src",
  manifest: "apps/web/package.json",
  modules: [
    "@workspace/ui/",
    "@workspace/contracts",
    "@workspace/contracts/",
    "@workspace/mocks",
    "@workspace/mocks/",
    "react",
    "react-dom/client",
    "@tanstack/react-form",
    "@tanstack/react-query",
    "@tanstack/react-router",
    "react-i18next",
    "i18next",
    "i18next-browser-languagedetector",
    "i18next-resources-to-backend",
    "zod",
    "cn",
    "lucide-react",
    "@internationalized/date",
    "temporal-polyfill",
    "msw",
    "msw/",
    "next-themes",
  ],
  // FullCalendar draws the week and day grid of the lesson calendar only.
  scoped: { "@fullcalendar/react": ["features/sessions/"] },
  elements: new Set([
    "div",
    "span",
    "p",
    "br",
    "hr",
    "b",
    "i",
    "em",
    "strong",
    "small",
    "sub",
    "sup",
    "mark",
    "abbr",
    "code",
    "pre",
    "kbd",
    "time",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "ul",
    "ol",
    "li",
    "dl",
    "dt",
    "dd",
    "section",
    "nav",
    "main",
    "header",
    "footer",
    "aside",
    "article",
    "figure",
    "figcaption",
    "blockquote",
    "img",
    "picture",
    "source",
    "svg",
    "g",
    "path",
    "circle",
    "rect",
    "line",
    "polyline",
    "polygon",
    "ellipse",
    "defs",
    "use",
    "title",
    "clipPath",
  ]),
}

const ui: Area = {
  src: "packages/ui/src",
  manifest: "packages/ui/package.json",
  modules: [
    "@workspace/ui/",
    "react",
    "react-dom",
    "react-dom/server",
    "react-aria-components",
    "@internationalized/date",
    "class-variance-authority",
    "cn",
    "lucide-react",
    "next-themes",
    "sonner",
  ],
}

/** Packages a manifest may list besides its modules: fonts, styles, tooling. */
const supportPackages = new Set([
  "@fontsource-variable/geist",
  "@fontsource/google-sans",
  "shadcn",
  "tw-animate-css",
  "@fullcalendar/react",
  "@workspace/ui",
])

const nativeBox = /^(date|time|datetime-local|month|week|number|search)$/

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return files(path)
    return /\.tsx?$/.test(entry.name) && !entry.name.endsWith(".d.ts")
      ? [path]
      : []
  })
}

function allowed(area: Area, file: string, specifier: string): boolean {
  if (specifier.startsWith(".") || specifier.startsWith("@/")) return true
  const isTest = /\.test\.tsx?$/.test(file)
  const list = isTest ? [...area.modules, ...testModules] : area.modules
  if (
    list.some((m) =>
      m.endsWith("/") ? specifier.startsWith(m) : specifier === m
    )
  )
    return true
  const at = relative(area.src, file)
  return Object.entries(area.scoped ?? {}).some(
    ([name, folders]) =>
      (specifier === name || specifier.startsWith(`${name}/`)) &&
      folders.some((folder) => at.startsWith(folder))
  )
}

function check(area: Area): string[] {
  const found: string[] = []
  for (const file of files(area.src)) {
    const text = readFileSync(file, "utf8")
    const lineOf = (offset: number) => text.slice(0, offset).split("\n").length
    const report = (offset: number, what: string) => {
      found.push(`${file}:${String(lineOf(offset))}: ${what}`)
    }
    const checkModule = (offset: number, specifier: string) => {
      if (!allowed(area, file, specifier))
        report(offset, `imports "${specifier}", which is not on the list`)
    }
    const { program, errors } = parseSync(file, text)
    if (errors.length > 0) report(0, "does not parse")
    new Visitor({
      ImportDeclaration(node) {
        checkModule(node.start, node.source.value)
      },
      ExportNamedDeclaration(node) {
        if (node.source) checkModule(node.start, node.source.value)
      },
      ExportAllDeclaration(node) {
        checkModule(node.start, node.source.value)
      },
      ImportExpression(node) {
        if (
          node.source.type === "Literal" &&
          typeof node.source.value === "string"
        )
          checkModule(node.start, node.source.value)
      },
      JSXOpeningElement(node) {
        if (
          area.elements &&
          node.name.type === "JSXIdentifier" &&
          /^[a-z]/.test(node.name.name) &&
          !area.elements.has(node.name.name)
        )
          report(
            node.start,
            `draws <${node.name.name}>; use the @workspace/ui component`
          )
        for (const attribute of node.attributes) {
          if (
            attribute.type === "JSXAttribute" &&
            attribute.name.type === "JSXIdentifier" &&
            attribute.name.name === "type" &&
            attribute.value?.type === "Literal" &&
            typeof attribute.value.value === "string" &&
            nativeBox.test(attribute.value.value)
          )
            report(
              node.start,
              `uses the browser's own ${attribute.value.value} box; use the react-aria field`
            )
        }
      },
    }).visit(program)
  }

  const manifest: unknown = JSON.parse(readFileSync(area.manifest, "utf8"))
  const dependencies =
    typeof manifest === "object" &&
    manifest !== null &&
    "dependencies" in manifest &&
    typeof manifest.dependencies === "object" &&
    manifest.dependencies !== null
      ? Object.keys(manifest.dependencies)
      : []
  for (const name of dependencies) {
    const listed =
      supportPackages.has(name) ||
      area.modules.some((m) => m === name || m.startsWith(`${name}/`))
    if (!listed)
      found.push(
        `${area.manifest}: depends on "${name}", which is not on the list`
      )
  }
  return found
}

const found = [web, ui].flatMap(check)
if (found.length > 0) {
  console.error(
    `ui-boundary: components are shadcn/ui on react-aria only (ADR-025).\n${found.join("\n")}`
  )
  process.exit(1)
}
