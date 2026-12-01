import type { Locator, Page } from "@playwright/test"
import pixelmatch from "pixelmatch"
import { PNG } from "pngjs"

/**
 * Prepares a page for a pixel comparison without its text (ADR-030): glyphs turn transparent,
 * icons keep their colour, and bars fixed or stuck outside the page body are hidden so they
 * cannot cover a region that was scrolled under them. Layout does not move.
 */
export async function hideText(page: Page, root: Locator) {
  const handle = await root.elementHandle()
  await page.evaluate((body) => {
    // Icons draw with `currentColor`; pin their colour before text colour goes.
    for (const icon of document.querySelectorAll("svg"))
      icon.style.setProperty("color", getComputedStyle(icon).color, "important")
    for (const element of document.querySelectorAll<HTMLElement>("body *")) {
      if (body?.contains(element) || element.contains(body)) continue
      const { position } = getComputedStyle(element)
      if (position === "fixed" || position === "sticky")
        element.style.setProperty("visibility", "hidden", "important")
    }
    const style = document.createElement("style")
    style.textContent = `
      *, *::before, *::after {
        color: transparent !important;
        -webkit-text-fill-color: transparent !important;
        text-shadow: none !important;
        caret-color: transparent !important;
      }
      ::placeholder { color: transparent !important; }
      svg * { color: inherit !important; }
      svg text, svg tspan { fill: transparent !important; }`
    document.head.append(style)
  }, handle)
}

/**
 * Runs one step after another. A region's screenshot scrolls its page to it, so two
 * screenshots of one page must not run at the same time.
 */
export function sequentially<Item>(
  items: readonly Item[],
  step: (item: Item) => Promise<void>
): Promise<void> {
  return items.reduce<Promise<void>>(
    (previous, item) => previous.then(() => step(item)),
    Promise.resolve()
  )
}

/** A region's image, with animations stopped and no caret. */
export async function shoot(region: Locator): Promise<Buffer> {
  return region.screenshot({ animations: "disabled", caret: "hide" })
}

/** Draws an image on a larger transparent canvas, top left, so two sizes can be compared. */
function padded(image: PNG, width: number, height: number): PNG {
  if (image.width === width && image.height === height) return image
  const canvas = new PNG({ width, height })
  PNG.bitblt(image, canvas, 0, 0, image.width, image.height, 0, 0)
  return canvas
}

export interface PixelDiff {
  /** Share of pixels that differ, 0 to 1. */
  ratio: number
  sameSize: boolean
  diff: Buffer
}

/** Compares the target's image of a region with the app's. */
export function comparePixels(target: Buffer, app: Buffer): PixelDiff {
  const want = PNG.sync.read(target)
  const got = PNG.sync.read(app)
  const width = Math.max(want.width, got.width)
  const height = Math.max(want.height, got.height)
  const diff = new PNG({ width, height })
  const changed = pixelmatch(
    padded(want, width, height).data,
    padded(got, width, height).data,
    diff.data,
    width,
    height,
    { threshold: 0.1 }
  )
  return {
    ratio: width * height === 0 ? 0 : changed / (width * height),
    sameSize: want.width === got.width && want.height === got.height,
    diff: PNG.sync.write(diff),
  }
}
