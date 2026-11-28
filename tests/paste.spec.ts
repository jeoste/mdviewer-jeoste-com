import { expect, test, type Page } from "@playwright/test"
import { watchOrigin } from "./origin"

const filler = Array.from({ length: 443 }, () => "mot").join(" ")
const documentSource = [
  "# Bilan",
  "",
  "Voici un paragraphe avec de l'*emphase* et du `code`.",
  "",
  "- une puce",
  "- une autre",
  "",
  filler,
].join("\n")

const trap = ["# Piège", "", "<script>window.__executed = true</script>", "", "<Stat value={42} />"].join("\n")

async function writeClipboard(page: Page, text: string) {
  await page.evaluate(async (value) => {
    await navigator.clipboard.writeText(value)
  }, text)
}

async function paste(page: Page, text: string) {
  await writeClipboard(page, text)
  await page.locator("body").press("ControlOrMeta+v")
}

async function visit(page: Page) {
  const origin = watchOrigin(page)
  await page.goto("/")
  return origin
}

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
})

test("coller un markdown affiche le Document dans la vue lecture", async ({ page }) => {
  const origin = await visit(page)
  await paste(page, documentSource)

  const bar = page.getByRole("banner")
  await expect(bar.getByText("Bilan")).toBeVisible()
  await expect(bar.getByText("2 min")).toBeVisible()
  await expect(page.getByRole("heading", { name: "Bilan" })).toBeVisible()
  await expect(page.getByText("Voici un paragraphe avec de l'")).toBeVisible()
  await expect(page.locator("em", { hasText: "emphase" })).toBeVisible()
  await expect(page.locator("code", { hasText: "code" })).toBeVisible()
  await expect(page.getByRole("listitem").filter({ hasText: "une puce" })).toBeVisible()
  await expect(page.getByRole("listitem").filter({ hasText: "une autre" })).toBeVisible()

  const column = await page.locator("article").evaluate((article) => {
    const style = getComputedStyle(article)
    const probe = document.createElement("span")
    probe.textContent = "0"
    probe.style.font = style.font
    article.append(probe)
    const width = probe.getBoundingClientRect().width
    probe.remove()
    return { max: Number.parseFloat(style.maxWidth), width }
  })
  expect(column.max / column.width).toBeCloseTo(70, 0)
  await expect(page.locator("article")).toHaveCSS("font-family", /Geist/)
  await page.evaluate(() => document.fonts.ready)

  const fonts = await page.evaluate(() => performance.getEntriesByType("resource").map((entry) => entry.name))
  const pageOrigin = new URL(page.url()).origin
  expect(fonts.some((url) => url.includes(".woff2") && new URL(url).origin === pageOrigin)).toBe(true)
  origin.expectNone()
})

test("un texte sans titre s'appelle Sans titre", async ({ page }) => {
  const origin = await visit(page)
  await paste(page, "Un paragraphe sans titre.")
  await expect(page.getByRole("banner").getByText("Sans titre")).toBeVisible()
  await expect(page.getByText("Un paragraphe sans titre.")).toBeVisible()
  origin.expectNone()
})

test("un script et du JSX restent du texte", async ({ page }) => {
  const origin = await visit(page)
  await paste(page, trap)
  await expect(page.getByText("window.__executed = true")).toBeVisible()
  await expect(page.getByText("<Stat value={42} />")).toBeVisible()
  await expect(page.locator("script", { hasText: "__executed" })).toHaveCount(0)
  expect(await page.evaluate(() => (window as Window & { __executed?: boolean }).__executed)).toBeUndefined()
  origin.expectNone()
})

test("coller dans un champ de saisie ne change pas le Document", async ({ page }) => {
  const origin = await visit(page)
  await page.evaluate(() => {
    const field = document.createElement("input")
    field.setAttribute("aria-label", "brouillon")
    document.body.append(field)
  })
  await writeClipboard(page, documentSource)
  await page.getByRole("textbox", { name: "brouillon" }).press("ControlOrMeta+v")
  await expect(page.getByRole("heading", { name: "Lire du markdown, joliment." })).toBeVisible()
  await expect(page.getByRole("banner")).toHaveCount(0)
  origin.expectNone()
})
