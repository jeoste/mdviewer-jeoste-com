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

test("l'en-tête YAML d'un Document n'est ni affiché ni dans le sommaire", async ({ page }) => {
  const origin = watchOrigin(page)
  await page.goto("/")
  await page.evaluate(async (value) => {
    await navigator.clipboard.writeText(value)
  }, "---\ntitle: Note interne\nauteur: Camille\n---\n\n# Compte rendu\n\n## Décisions\n\nLe texte.\n")
  await page.locator("body").press("ControlOrMeta+v")
  await expect(page.getByRole("heading", { name: "Compte rendu" })).toBeVisible()
  await expect(page.getByRole("banner")).toContainText("Compte rendu")
  await expect(page.locator("article")).not.toContainText("auteur")
  await expect(page.locator("article hr")).toHaveCount(0)
  await expect(toc(page).getByRole("link")).toHaveText(["Décisions"])
  origin.expectNone()
})

test.describe("sur mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test("le sommaire est replié au-dessus du texte pleine largeur, s'ouvre au clic et ses liens marchent", async ({ page }) => {
    const origin = await openDocument(page)
    const fold = toc(page).getByText("Sommaire", { exact: true })
    await expect(fold).toBeVisible()
    await expect(toc(page).getByRole("link", { name: "Budget" })).toBeHidden()
    const tocTop = await toc(page).evaluate((nav) => nav.getBoundingClientRect().top)
    const articleTop = await page.locator("article").evaluate((article) => article.getBoundingClientRect().top)
    expect(tocTop).toBeLessThan(articleTop)
    const article = await page.locator("article").boundingBox()
    expect(article?.x).toBe(0)
    expect(article?.width).toBe(390)

    await fold.click()
    await toc(page).getByRole("link", { name: "Budget" }).click()
    await expect(page).toHaveURL(/#budget$/)
    await expect(page.getByRole("heading", { name: "Budget" })).toBeInViewport()
    origin.expectNone()
  })
})
