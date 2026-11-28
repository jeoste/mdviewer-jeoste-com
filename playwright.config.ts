import { defineConfig } from "@playwright/test"

// PORT lets several worktrees run the e2e suite at once.
const url = `http://127.0.0.1:${process.env.PORT ?? 4173}`

export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  use: { baseURL: url },
  webServer: {
    command: "pnpm preview",
    url,
    reuseExistingServer: false,
    timeout: 30_000,
  },
})
