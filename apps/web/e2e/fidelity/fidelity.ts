import {
  expect,
  type Locator,
  type Page,
  type TestInfo,
} from "@playwright/test"

import { freezeClock } from "../support/clock"
import { signIn } from "../support/sign-in"
import {
  defaultBoxTolerance,
  defaultPixelTolerance,
  frames,
  listSizesOf,
  sharedRegions,
  type FidelityPage,
  type Region,
} from "./pages"
import { comparePixels, hideText, sequentially, shoot } from "./pixels"
import { boxDifferences, readBoxes, readStructure } from "./structure"
import { openTarget, targetView } from "./target"

/** One side of a comparison: the target or the app, opened in its own tab. */
export interface Side {
  page: Page
  /** The page body: the target's `data-view` section, the app's page frame. */
  root: Locator
  /** The column boxes are measured from. */
  frame: Locator
  /** This side's selector of a region. */
  select: (region: Region) => string
}

/** Opens the target page of an entry in a tab of its own. */
export async function openTargetSide(
  page: Page,
  entry: FidelityPage
): Promise<Side> {
  await freezeClock(page)
  await openTarget(page, entry.view)
  return {
    page,
    root: targetView(page, entry.view),
    frame: page.locator(frames[entry.shell].target),
    select: (region) => region.target,
  }
}

/**
 * Opens the app page of an entry with its lists sized to the target's counts (test-only
 * fixture, `target-counts.json`, or the open target page); the app's normal mock data is left
 * as it is.
 */
export async function openAppSide(
  page: Page,
  entry: FidelityPage,
  target: Side
): Promise<Side> {
  const app = entry.app
  if (!app) throw new Error(`${entry.view} has no app address yet`)
  await freezeClock(page)
  const sizes = JSON.stringify(
    await listSizesOf(entry, (selector) =>
      target.root.locator(selector).filter({ visible: true }).count()
    )
  )
  await page.addInitScript((value) => {
    sessionStorage.setItem("studiom.mock.listSizes", value)
  }, sizes)
  if (app.signIn) await signIn(page, app.signIn.user, app.signIn.shell)
  await page.goto(app.path)
  const frame = page.locator(frames[entry.shell].app).first()
  await expect(
    app.heading
      ? frame.getByRole("heading", { level: 1, name: app.heading })
      : frame.getByRole("heading", { level: 1 }).first()
  ).toBeVisible()
  await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0)
  await page.evaluate(() => document.fonts.ready)
  return { page, root: frame, frame, select: (region) => region.app }
}

/**
 * Structure gate: role counts, table columns, and the number and boxes of each region must
 * equal the target's. Text is not compared.
 */
export async function expectSameStructure(
  target: Side,
  app: Side,
  entry: FidelityPage
) {
  const [want, got] = await Promise.all([
    readStructure(target.root),
    readStructure(app.root),
  ])
  expect.soft(got.roles, "role counts").toEqual(want.roles)
  expect.soft(got.tables, "table columns").toEqual(want.tables)

  const tolerance = entry.boxTolerance ?? defaultBoxTolerance
  const differences = await Promise.all(
    (entry.regions ?? sharedRegions).map(async (region) => {
      const [targetBoxes, appBoxes] = await Promise.all([
        readBoxes(target.frame, target.root.locator(target.select(region))),
        readBoxes(app.frame, app.root.locator(app.select(region))),
      ])
      return {
        found: targetBoxes.length,
        lines: boxDifferences(region.name, targetBoxes, appBoxes, tolerance),
      }
    })
  )
  expect(
    differences.reduce((sum, region) => sum + region.found, 0),
    "regions found in the target page; list the page's own regions"
  ).toBeGreaterThan(0)
  expect(
    differences.flatMap((region) => region.lines),
    "region boxes"
  ).toEqual([])
}

/**
 * Pixel gate: each region's image, with text hidden on both sides, may differ from the
 * target's by at most the page's tolerance. Target, app and diff images of a failing region
 * are attached to the report.
 */
export async function expectSamePixels(
  target: Side,
  app: Side,
  entry: FidelityPage,
  info: TestInfo
) {
  await Promise.all([
    hideText(target.page, target.root),
    hideText(app.page, app.root),
  ])
  const tolerance = entry.pixelTolerance ?? defaultPixelTolerance
  const failures: string[] = []

  /** Compares the nth visible match of a region on both sides. */
  const compareMatch = async (
    name: string,
    targetMatch: Locator,
    appMatch: Locator
  ) => {
    const want = await shoot(targetMatch)
    const got = await shoot(appMatch)
    const result = comparePixels(want, got)
    if (result.sameSize && result.ratio <= tolerance) return
    failures.push(
      result.sameSize
        ? `${name}: ${(result.ratio * 100).toFixed(2)}% of pixels differ`
        : `${name}: sizes differ`
    )
    await Promise.all([
      info.attach(`${name}-target.png`, {
        body: want,
        contentType: "image/png",
      }),
      info.attach(`${name}-app.png`, { body: got, contentType: "image/png" }),
      info.attach(`${name}-diff.png`, {
        body: result.diff,
        contentType: "image/png",
      }),
    ])
  }

  const pairs = await Promise.all(
    (entry.regions ?? sharedRegions).map(async (region) => {
      const targetMatches = target.root
        .locator(target.select(region))
        .filter({ visible: true })
      const appMatches = app.root
        .locator(app.select(region))
        .filter({ visible: true })
      const [count, appCount] = await Promise.all([
        targetMatches.count(),
        appMatches.count(),
      ])
      if (appCount !== count) {
        failures.push(
          `${region.name}: target has ${count}, app has ${appCount}`
        )
        return []
      }
      return Array.from({ length: count }, (_, index) => ({
        name: `${region.name}-${index + 1}`,
        target: targetMatches.nth(index),
        app: appMatches.nth(index),
      }))
    })
  )
  expect(
    pairs.flat().length + failures.length,
    "regions found in the target page; list the page's own regions"
  ).toBeGreaterThan(0)
  await sequentially(pairs.flat(), (pair) =>
    compareMatch(pair.name, pair.target, pair.app)
  )
  expect(failures, "region pixels").toEqual([])
}
