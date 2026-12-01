import { readFile } from "node:fs/promises"
import { extname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

import { expect, type Page } from "@playwright/test"

/**
 * Serves the target (`docs/target/html/`, ADR-030) to the browser under its own origin, so
 * the target and the app are drawn by the same engine, profile, theme and clock.
 */
const origin = "http://target.fidelity.test"
const repo = fileURLToPath(new URL("../../../../", import.meta.url))
const targetDir = resolve(repo, "docs/target/html")
const geistDir = resolve(
  repo,
  "packages/ui/node_modules/@fontsource-variable/geist"
)

const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".woff2": "font/woff2",
}

/**
 * The target asks for "Geist" but does not ship it. The app's own copy of the font is served
 * under that name, so both sides are measured in the font the target names.
 */
const geistLink = '<link rel="stylesheet" href="/__geist/index.css">'

async function body(path: string): Promise<string | Buffer | null> {
  if (path.startsWith("/__geist/")) {
    const file = resolve(geistDir, path.slice("/__geist/".length))
    if (!file.startsWith(geistDir)) return null
    if (extname(file) !== ".css") return readFile(file)
    const css = await readFile(file, "utf8")
    return css.replaceAll("'Geist Variable'", "'Geist'")
  }
  const file = resolve(targetDir, `.${path === "/" ? "/index.html" : path}`)
  if (!file.startsWith(targetDir)) return null
  if (extname(file) !== ".html") return readFile(file)
  const html = await readFile(file, "utf8")
  return html.replace("</head>", `${geistLink}</head>`)
}

/** Answers every request to the target origin from the files on disk. */
async function serveTarget(page: Page) {
  await page.route(`${origin}/**`, async (route) => {
    const { pathname } = new URL(route.request().url())
    const content = await body(decodeURIComponent(pathname)).catch(() => null)
    if (content === null) {
      await route.fulfill({ status: 404, body: "" })
      return
    }
    await route.fulfill({
      status: 200,
      contentType: types[extname(pathname) || ".html"] ?? "text/plain",
      body: content,
    })
  })
}

/** Opens a target page by its `data-view` and waits for it to show. */
export async function openTarget(page: Page, view: string) {
  await serveTarget(page)
  await page.goto(`${origin}/index.html#${view}`)
  await expect(targetView(page, view)).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

/** The page body of a target page: its `data-view` section. */
export function targetView(page: Page, view: string) {
  return page.locator(`[data-view="${view}"]:not([hidden])`)
}
