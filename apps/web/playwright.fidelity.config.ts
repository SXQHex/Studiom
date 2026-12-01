import { defineConfig } from "@playwright/test"
import { baseConfig } from "./e2e/support/base.config"
import { profiles } from "./e2e/support/profiles"

/**
 * Target fidelity suite (ADR-030): each app page against its target page, structure and
 * region pixels, on all four profiles (ADR-009). The target is drawn live in the same browser,
 * so there are no stored baselines.
 */
export default defineConfig({
  ...baseConfig,
  testDir: "./e2e/fidelity",
  testMatch: "**/*.fidelity.spec.ts",
  projects: profiles,
})
