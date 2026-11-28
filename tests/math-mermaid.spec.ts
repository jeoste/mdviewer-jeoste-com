import { expect, test, type Page } from "@playwright/test"
import { watchOrigin } from "./origin"

const formulas = [
  "# Pagination",
  "",
  "Pour $n$ commandes, le nombre d'appels est :",
  "",
  "$$",
  "\\text{appels} = \\left\\lceil \\frac{n}{p} \\right\\rceil",
  "$$",
].join("\n")

const diagram = [
  "# Flux",
  "",
  "```mermaid",
  "graph LR",
  "  Client -->|appel| Passerelle",
  "  Passerelle --> Commandes",
  "```",
].join("\n")

const plain = ["# Notes", "", "Un paragraphe sans formule ni diagramme."].join("\n")

// Lazy chunks are named after their module (math, katex, mermaid, beautiful-mermaid, elk).
const heavy = /math|katex|mermaid|elk/i

async function open(page: Page, text: string) {
  const origin = watchOrigin(page)
  const requested: string[] = []
  page.on("request", (request) => requested.push(request.url()))
  await page.goto("/")
  await page.evaluate(async (value) => {
    await navigator.clipboard.writeText(value)
  }, text)
  await page.locator("body").press("ControlOrMeta+v")
  await expect(page.getByRole("banner")).toBeVisible()
  return { origin, requested }
}

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
})

test("une formule en ligne et une formule en bloc sont rendues", async ({ page }) => {
  const { origin } = await open(page, formulas)
  const article = page.locator("article")
  await expect(article.locator(".math.inline .katex")).toHaveCount(1)
  await expect(article.locator(".math.block .katex-display")).toHaveCount(1)
  await expect(article.locator(".katex-display")).toContainText("appels")
  await expect(article.getByText("$$")).toHaveCount(0)
  await page.evaluate(() => document.fonts.ready)
  origin.expectNone()
})

test("un bloc mermaid est rendu en diagramme, en thème clair comme sombre", async ({ page }) => {
  const { origin } = await open(page, diagram)
  const svg = page.locator("article .mermaid svg")
  await expect(svg).toBeVisible()
  await expect(svg.locator("text", { hasText: "Passerelle" })).toBeVisible()
  await expect(page.locator("article").getByText("graph LR")).toHaveCount(0)

  const fill = () => svg.locator("text", { hasText: "Passerelle" }).evaluate((text) => getComputedStyle(text).fill)
  const light = await fill()
  await page.getByRole("button", { name: "Passer en thème sombre" }).click()
  await expect(page.locator("html")).toHaveClass(/dark/)
  await expect.poll(fill).not.toBe(light)
  const dark = await fill()
  await page.getByRole("button", { name: "Passer en thème clair" }).click()
  await expect.poll(fill).toBe(light)
  expect(luminance(light)).toBeLessThan(luminance(dark))

  await page.evaluate(() => document.fonts.ready)
  origin.expectNone()
})

test("le libellé d'une flèche Mermaid se lit en thème clair comme sombre", async ({ page }) => {
  const { origin } = await open(page, diagram)
  const label = page.locator("article .mermaid svg .edge-label text", { hasText: "appel" })
  await expect(label).toBeVisible()
  const contrast = () =>
    label.evaluate((text) => [getComputedStyle(text).fill, getComputedStyle(document.body).backgroundColor])
  const [lightFill, lightBackground] = await contrast()
  expect(contrastRatio(lightFill, lightBackground)).toBeGreaterThan(3)

  await page.getByRole("button", { name: "Passer en thème sombre" }).click()
  await expect(page.locator("html")).toHaveClass(/dark/)
  const [darkFill, darkBackground] = await contrast()
  expect(contrastRatio(darkFill, darkBackground)).toBeGreaterThan(3)
  origin.expectNone()
})

test("un Document sans maths ni Mermaid ne charge ni KaTeX ni Mermaid", async ({ page }) => {
  const { origin, requested } = await open(page, plain)
  await expect(page.getByText("Un paragraphe sans formule ni diagramme.")).toBeVisible()
  await page.waitForLoadState("networkidle")
  expect(requested.filter((url) => heavy.test(url))).toEqual([])
  origin.expectNone()
})

function luminance(color: string) {
  const [r, g, b] = (color.match(/\d+(\.\d+)?/g) ?? []).map(Number)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// WCAG contrast of two computed colours: rgb(0-255) or color(srgb 0-1).
function contrastRatio(a: string, b: string) {
  const [la, lb] = [a, b].map((color) => {
    const scale = color.startsWith("color(") ? 1 : 255
    const [r, g, bl] = (color.match(/\d+(\.\d+)?/g) ?? []).map((value) => Number(value) / scale)
    const linear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(bl)
  })
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}
