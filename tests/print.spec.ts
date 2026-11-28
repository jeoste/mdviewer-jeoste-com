import { expect, test, type Page } from "@playwright/test"
import { watchOrigin } from "./origin"

const documentSource = ["# Bilan", "", "Un paragraphe."].join("\n")

async function open(page: Page, text = documentSource) {
  const origin = watchOrigin(page)
  await page.goto("/")
  await page.evaluate(async (value) => {
    await navigator.clipboard.writeText(value)
  }, text)
  await page.locator("body").press("ControlOrMeta+v")
  await expect(page.getByRole("heading", { name: "Bilan" })).toBeVisible()
  return origin
}

async function stubPrint(page: Page) {
  await page.evaluate(() => {
    document.documentElement.dataset.printCalls = "0"
    window.print = () => {
      const next = Number(document.documentElement.dataset.printCalls ?? "0") + 1
      document.documentElement.dataset.printCalls = String(next)
    }
  })
}

function printCalls(page: Page) {
  return page.locator("html").getAttribute("data-print-calls")
}

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
})

test("le bouton « Exporter en PDF » ouvre l'impression", async ({ page }) => {
  const origin = await open(page)
  await stubPrint(page)
  await page.getByRole("button", { name: "Exporter en PDF" }).click()
  await expect(printCalls(page)).resolves.toBe("1")
  origin.expectNone()
})

test("⌘P ouvre l'impression du Document", async ({ page }) => {
  const origin = await open(page)
  await stubPrint(page)
  await page.keyboard.press("ControlOrMeta+p")
  await expect(printCalls(page)).resolves.toBe("1")
  origin.expectNone()
})

const LIGHT = { page: "rgb(255, 255, 255)", code: "rgb(244, 244, 245)" }
const DARK_PAGE = "rgb(10, 10, 10)"

const printable = ["# Bilan", "", "## Détail", "", "```", "const a = 1", "```"].join("\n")

test("en impression, le thème reste clair et la barre comme le sommaire disparaissent", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" })
  const origin = await open(page, printable)
  await expect(page.locator("body")).toHaveCSS("background-color", DARK_PAGE)
  await expect(page.locator("html")).toHaveClass(/dark/)
  await expect(page.getByRole("button", { name: "Exporter en PDF" })).toBeVisible()
  await expect(page.getByRole("navigation", { name: "Sommaire" })).toBeVisible()

  await page.emulateMedia({ colorScheme: "dark", media: "print" })
  await expect(page.locator("html")).toHaveClass(/dark/)
  await expect(page.locator("body")).toHaveCSS("background-color", LIGHT.page)
  await expect(page.locator("article pre")).toHaveCSS("background-color", LIGHT.code)
  await expect(page.getByRole("button", { name: "Exporter en PDF" })).toBeHidden()
  await expect(page.getByRole("navigation", { name: "Sommaire" })).toBeHidden()
  await expect(page.locator(".print-title")).toBeVisible()
  await expect(page.locator(".print-title")).toHaveText("Bilan")
  origin.expectNone()
})

const blocks = [
  "# Bilan",
  "",
  "## Détail",
  "",
  "> Une citation.",
  "",
  "| A | B |",
  "| --- | --- |",
  "| 1 | 2 |",
  "",
  "```",
  "const a = 1",
  "```",
  "",
  "::graph-stat",
  "---",
  "title: GAINS",
  "items:",
  '  - value: "1"',
  "    label: point",
  "---",
  "::",
  "",
  "::graph-inconnu",
  "---",
  "title: TEST",
  "---",
  "::",
].join("\n")

test("en impression, le titre en tête est celui du Document, pas le nom du fichier", async ({ page }) => {
  const origin = watchOrigin(page)
  await page.goto("/")
  const chooser = page.waitForEvent("filechooser")
  await page.getByRole("button", { name: "Ouvrir" }).click()
  await (await chooser).setFiles("tests/fixtures/notes.md")
  await expect(page.getByRole("banner").getByText("notes.md")).toBeVisible()
  await expect(page.getByRole("heading", { name: "Notes" })).toBeVisible()

  await page.emulateMedia({ media: "print" })
  await expect(page.locator(".print-title")).toHaveText("Notes")
  origin.expectNone()
})

test("en impression, le code, les tableaux, les citations et les Figures ne se coupent pas, ni juste après un titre", async ({ page }) => {
  const origin = await open(page, blocks)
  await expect(page.getByRole("figure", { name: "GAINS" })).toBeVisible()
  await expect(page.getByText("Figure non reconnue")).toBeVisible()

  await page.emulateMedia({ media: "print" })
  await expect(page.locator("article pre").first()).toHaveCSS("break-inside", "avoid")
  await expect(page.locator("article table")).toHaveCSS("break-inside", "avoid")
  await expect(page.locator("article blockquote")).toHaveCSS("break-inside", "avoid")
  await expect(page.locator("article figure").first()).toHaveCSS("break-inside", "avoid")
  await expect(page.locator(".unknown-figure")).toHaveCSS("break-inside", "avoid")
  await expect(page.getByRole("heading", { name: "Détail" })).toHaveCSS("break-after", "avoid")
  origin.expectNone()
})
