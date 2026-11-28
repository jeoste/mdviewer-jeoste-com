import { expect, test, type Page } from "@playwright/test"
import { watchOrigin } from "./origin"

const filler = Array.from({ length: 12 }, () => Array.from({ length: 80 }, () => "mot").join(" ")).join("\n\n")
const documentSource = [
  "# Cadrage",
  "",
  filler,
  "## Contexte",
  "",
  filler,
  "### Acteurs",
  "",
  filler,
  "#### Détail ignoré",
  "",
  filler,
  "## Planning",
  "",
  filler,
  "## Budget",
  "",
  filler,
].join("\n")

async function openDocument(page: Page) {
  const origin = watchOrigin(page)
  await page.goto("/")
  await page.evaluate(async (value) => {
    await navigator.clipboard.writeText(value)
  }, documentSource)
  await page.locator("body").press("ControlOrMeta+v")
  await expect(page.getByRole("heading", { name: "Cadrage" })).toBeVisible()
  return origin
}

const toc = (page: Page) => page.getByRole("navigation", { name: "Sommaire" })

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
})

test("le sommaire liste les titres de niveau 2 et 3 du Document", async ({ page }) => {
  const origin = await openDocument(page)
  await expect(toc(page)).toBeVisible()
  await expect(toc(page).getByRole("link")).toHaveText(["Contexte", "Acteurs", "Planning", "Budget"])
  origin.expectNone()
})

test("la section visible est mise en valeur pendant le défilement", async ({ page }) => {
  const origin = await openDocument(page)
  await expect(toc(page).getByRole("link", { name: "Contexte" })).toHaveAttribute("aria-current", "location")

  await page.getByRole("heading", { name: "Planning" }).evaluate((heading) => window.scrollTo(0, window.scrollY + heading.getBoundingClientRect().top - 100))
  await expect(toc(page).getByRole("link", { name: "Planning" })).toHaveAttribute("aria-current", "location")
  await expect(toc(page).locator("[aria-current]")).toHaveCount(1)

  await page.getByRole("heading", { name: "Acteurs" }).evaluate((heading) => window.scrollTo(0, window.scrollY + heading.getBoundingClientRect().top - 100))
  await expect(toc(page).getByRole("link", { name: "Acteurs" })).toHaveAttribute("aria-current", "location")
  origin.expectNone()
})

test("cliquer une entrée du sommaire amène au titre et met son ancre dans l'URL", async ({ page }) => {
  const origin = await openDocument(page)
  await toc(page).getByRole("link", { name: "Budget" }).click()

  await expect(page).toHaveURL(/#budget$/)
  const heading = page.getByRole("heading", { name: "Budget" })
  await expect(heading).toBeInViewport()
  const headerBottom = await page.getByRole("banner").evaluate((bar) => bar.getBoundingClientRect().bottom)
  const headingTop = await heading.evaluate((element) => element.getBoundingClientRect().top)
  expect(headingTop).toBeGreaterThanOrEqual(headerBottom)
  await expect(toc(page).getByRole("link", { name: "Budget" })).toHaveAttribute("aria-current", "location")
  origin.expectNone()
})

test("chaque titre du Document a une ancre", async ({ page }) => {
  const origin = await openDocument(page)
  for (const name of ["Cadrage", "Contexte", "Acteurs", "Détail ignoré", "Planning", "Budget"]) {
    await expect(page.getByRole("heading", { name })).toHaveAttribute("id", /.+/)
  }
  origin.expectNone()
})

test("en largeur mobile, le sommaire est replié et le texte occupe toute la largeur", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const origin = await openDocument(page)
  await expect(toc(page)).toBeHidden()
  const article = await page.locator("article").boundingBox()
  expect(article?.x).toBe(0)
  expect(article?.width).toBe(390)
  origin.expectNone()
})
