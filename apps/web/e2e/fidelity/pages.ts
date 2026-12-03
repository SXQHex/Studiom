import { readFileSync } from "node:fs"

import { z } from "zod"

/**
 * Every target page (`docs/target/page-map.md`) with the address that draws it and how far the
 * fidelity suite guards it (ADR-030). A page's own fix work turns its guard on; from then on CI
 * keeps it equal to the target on all four profiles (ADR-009).
 *
 * - `none`: not checked yet; the tests are skipped, so an unfinished page does not fail CI.
 * - `structure`: roles, tables, region counts and boxes must equal the target's.
 * - `all`: the structure, and the pixels of each region with its text hidden.
 */
type Guard = "none" | "structure" | "all"

/** The target shells and where their page column starts, beside the side panel. */
type Shell = "management" | "me" | "auth" | "public"

/**
 * Where a list's size comes from: a data array or hand-written markup of the target counts
 * (`target-counts.json`), or, when the target's script adds to an array as it starts, the
 * visible matches of a selector in the live target page.
 */
type CountSource =
  | { array: string }
  | { markup: "rows" | "cards" | "listItems" }
  | { rendered: string }

/** One part of a page compared on its own: every visible match of each selector. */
export interface Region {
  name: string
  /** CSS selector inside the target's `data-view` section. */
  target: string
  /** CSS selector inside the app's page frame. */
  app: string
}

export interface FidelityPage {
  /** The target page's `data-view`. */
  view: string
  guard: Guard
  shell: Shell
  /** The app address and how it opens; absent while the page is not drawn. */
  app?: {
    path: string
    /** The sample user that signs in first, and the shell the sign-in lands in. */
    signIn?: SignIn
    /** The page's level 1 heading, when the frame has more than one. */
    heading?: string
  }
  /** Mock list operations sized to the target, by operation name (`people_list_v1`). */
  lists?: Record<string, CountSource>
  /** Regions to compare; the shared ones below when absent. */
  regions?: Region[]
  /**
   * A part whose roles are not counted by the structure gate, by Erkin's decision
   * (`proposals.md`); its box and pixels are still compared through the regions.
   */
  unstructured?: Region
  /**
   * Roles the app has beyond the target's, by Erkin's decision (`proposals.md`), such as the
   * `tabpanel` of react-aria tabs (S20); the structure gate adds them to the target's counts.
   */
  addedRoles?: Record<string, number>
  /** How far a region's box may be from the target's, in CSS px. */
  boxTolerance?: number
  /** Share of a region's pixels that may differ with its text hidden. */
  pixelTolerance?: number
}

/** Page frames: the column a page is drawn in, measured from its top start corner. */
export const frames: Record<Shell, { target: string; app: string }> = {
  management: { target: "#main", app: "main[data-slot='sidebar-inset']" },
  me: { target: "#mshell .mmain", app: "main" },
  auth: { target: "#authshell .ax-grid", app: "body" },
  public: { target: "#pubshell .pmain", app: "main" },
}

/** The parts most target pages share; a page lists its own when it has others. */
export const sharedRegions: Region[] = [
  {
    name: "page-header",
    target: ".page-head",
    app: "[data-slot='page-header']",
  },
  { name: "tabs", target: "[role='tablist']", app: "[role='tablist']" },
  { name: "toolbar", target: ".toolbar", app: "[data-slot='toolbar']" },
  { name: "card", target: ".card", app: "[data-slot='card']" },
  { name: "table-header", target: "thead", app: "thead" },
  {
    name: "table-row",
    target: "tbody > tr:first-child",
    app: "tbody > tr:first-child",
  },
]

export const defaultBoxTolerance = 2
export const defaultPixelTolerance = 0.01

interface SignIn {
  user: string
  shell: "management" | "me"
}

const owner: SignIn = { user: "Business sahibi (", shell: "management" }
const instructor: SignIn = { user: "Eğitmen (Ritim)", shell: "me" }
const member: SignIn = { user: "Üye, iki organizasyonda", shell: "me" }

/** A target page, the app address that draws it and who opens it. */
function entry(
  shell: Shell,
  view: string,
  app?: FidelityPage["app"],
  own: Partial<FidelityPage> = {}
): FidelityPage {
  return { view, guard: "none", shell, ...(app ? { app } : {}), ...own }
}

const management = (
  view: string,
  path?: string,
  own: Partial<FidelityPage> = {}
) => entry("management", view, path ? { path, signIn: owner } : undefined, own)
const instructorPage = (view: string, path?: string) =>
  entry("management", view, path ? { path, signIn: instructor } : undefined)
const memberPage = (view: string, path?: string) =>
  entry("me", view, path ? { path, signIn: member } : undefined)
const authPage = (view: string, path?: string) =>
  entry("auth", view, path ? { path } : undefined)

export const fidelityPages: FidelityPage[] = [
  management("genel-bakis", "/management/center/today/today", {
    guard: "all",
  }),
  management("program", "/management/center/program/calendar", {
    guard: "all",
    // FullCalendar's grid keeps its own table semantics (S15).
    unstructured: {
      name: "calendar",
      target: ".cal-scroll",
      app: "[data-slot='calendar']",
    },
  }),
  management("seans", "/management/center/program/sessions/ses_moda_0110", {
    guard: "all",
    // The target's tab panels have no role; react-aria's carry `tabpanel` (S20).
    addedRoles: { tabpanel: 1 },
  }),
  management("talepler", "/management/center/program/privateRequests", {
    guard: "all",
  }),
  management("etkinlikler", "/management/center/program/events", {
    guard: "all",
  }),
  management("etkinlik", "/management/center/program/events/evt_moda_0001", {
    guard: "all",
    // The target's tab panels have no role; react-aria's carry `tabpanel` (S20).
    addedRoles: { tabpanel: 1 },
  }),
  management("uyeler", "/management/center/people/members", {
    guard: "all",
    // The target adds people to `stu` as it starts; the table shows what it renders.
    lists: { center_members_list_v1: { rendered: "tbody > tr" } },
  }),
  management("uye"),
  management("uye-hesaplar"),
  management("uye-birlestir"),
  management("adaylar", "/management/center/people/leads"),
  management("gelen-kutusu", "/management/center/people/inbox"),
  management("paketler", "/management/organization/definitions/packages"),
  management("finans", "/management/center/sales/sales"),
  management("hakedis", "/management/center/sales/payroll"),
  management("merkezler", "/management/organization/organizations/centers"),
  management("studyo", "/management/organization/organizations/profile"),
  management("ayarlar", "/management/center/centers/settings"),
  management("otomasyon", "/management/organization/definitions/automation"),
  management("raporlar", "/management/center/centers/reports"),
  management("denetim", "/management/center/centers/audit"),
  management("belgeler", "/management/organization/definitions/documents"),
  management("hesap", "/me/account"),
  management("yardim", "/management/help"),
  instructorPage("egt-bugun", "/me/home"),
  instructorPage("egt-program", "/me/program"),
  instructorPage("egt-seans"),
  instructorPage("egt-hakedis", "/me/wallet"),
  memberPage("m-dersler", "/me/home"),
  memberPage("m-rez", "/me/program"),
  memberPage("m-haklarim", "/me/wallet"),
  memberPage("m-ozel", "/me/requests"),
  memberPage("m-bildirim"),
  memberPage("m-hesap", "/me/account"),
  authPage("a-giris", "/auth/login"),
  authPage("a-kayit", "/auth/signup"),
  authPage("a-dogrula", "/auth/verify"),
  authPage("a-parola", "/auth/forgot"),
  authPage("a-yeni-parola", "/auth/reset?token=ornek"),
  authPage("a-mfa", "/auth/mfa"),
  authPage("a-kurulum"),
  authPage("a-davet", "/auth/invite?token=ornek-davet"),
  authPage("a-davet-bitti", "/auth/invite-expired"),
  authPage("a-alan", "/auth/no-access"),
  authPage("a-silindi", "/auth/account-deleted"),
  entry("public", "p-takvim"),
  entry("public", "p-basvuru"),
  entry("public", "p-kapali"),
]

/** What each target page shows, written by `pnpm target:counts`. */
const counts = z
  .object({
    views: z.record(
      z.string(),
      z.object({
        arrays: z.record(z.string(), z.number()),
        markup: z.record(z.string(), z.number()),
      })
    ),
  })
  .parse(
    JSON.parse(
      readFileSync(new URL("target-counts.json", import.meta.url), "utf8")
    )
  )

/** The size each list of a page takes from its target. */
export async function listSizesOf(
  page: FidelityPage,
  rendered: (selector: string) => Promise<number>
): Promise<Record<string, number>> {
  const view = counts.views[page.view]
  if (!view) throw new Error(`target-counts.json has no page ${page.view}`)
  const sizes = await Promise.all(
    Object.entries(page.lists ?? {}).map(async ([operation, source]) => {
      const size =
        "rendered" in source
          ? await rendered(source.rendered)
          : "array" in source
            ? view.arrays[source.array]
            : view.markup[source.markup]
      if (size === undefined)
        throw new Error(
          `${page.view}: the target counts have no ${JSON.stringify(source)}`
        )
      return [operation, size] as const
    })
  )
  return Object.fromEntries(sizes)
}
