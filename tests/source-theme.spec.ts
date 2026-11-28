import { expect, test, type Page } from "@playwright/test"
import { watchOrigin } from "./origin"

const documentSource = ["# Bilan", "", "Voici de l'*emphase*.", "", "```ts", "const a = 1", "```"].join("\n")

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

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
})

test("le bouton Source bascule entre le rendu et le markdown brut du Document", async ({ page }) => {
  const origin = await open(page)
  const source = page.getByRole("button", { name: "Source" })
  await expect(source).toHaveAttribute("aria-pressed", "false")

  await source.click()
  await expect(source).toHaveAttribute("aria-pressed", "true")
  await expect(page.getByText("# Bilan")).toBeVisible()
  await expect(page.getByText("Voici de l'*emphase*.")).toBeVisible()
  await expect(page.getByRole("heading", { name: "Bilan" })).toHaveCount(0)
  await expect(page.getByRole("textbox")).toHaveCount(0)

  await source.click()
  await expect(page.getByRole("heading", { name: "Bilan" })).toBeVisible()
  await expect(page.getByText("# Bilan")).toHaveCount(0)
  origin.expectNone()
})

test("la touche S bascule entre le rendu et le markdown brut", async ({ page }) => {
  const origin = await open(page)
  await page.keyboard.press("s")
  await expect(page.getByText("# Bilan")).toBeVisible()
  await expect(page.getByRole("heading", { name: "Bilan" })).toHaveCount(0)
  await page.keyboard.press("s")
  await expect(page.getByRole("heading", { name: "Bilan" })).toBeVisible()
  await expect(page.getByText("# Bilan")).toHaveCount(0)
  origin.expectNone()
})

test("S tapée dans un champ de saisie ne bascule pas vers la source", async ({ page }) => {
  const origin = await open(page)
  await page.evaluate(() => {
    const field = document.createElement("input")
    field.setAttribute("aria-label", "brouillon")
    document.body.append(field)
  })
  const field = page.getByRole("textbox", { name: "brouillon" })
  await field.press("s")
  await expect(field).toHaveValue("s")
  await expect(page.getByRole("heading", { name: "Bilan" })).toBeVisible()
  await expect(page.getByRole("button", { name: "Source" })).toHaveAttribute("aria-pressed", "false")
  origin.expectNone()
})

const LIGHT = { page: "rgb(255, 255, 255)", code: "rgb(244, 244, 245)" }
const DARK = { page: "rgb(10, 10, 10)", code: "rgb(31, 31, 31)" }

async function expectTheme(page: Page, theme: typeof LIGHT) {
  await expect(page.locator("body")).toHaveCSS("background-color", theme.page)
  // The code block background sits on <pre> since #5 (prose.css).
  await expect(page.locator("article pre")).toHaveCSS("background-color", theme.code)
}

for (const [scheme, theme] of [
  ["light", LIGHT],
  ["dark", DARK],
] as const) {
  test.describe(`système en ${scheme === "dark" ? "sombre" : "clair"}`, () => {
    test.use({ colorScheme: scheme })

    test("le thème suit la préférence du système au premier affichage", async ({ page }) => {
      const origin = watchOrigin(page)
      await page.goto("/")
      await expect(page.locator("body")).toHaveCSS("background-color", theme.page)
      origin.expectNone()
    })

    test("le premier affichage suit le système avant même le JavaScript", async ({ page }) => {
      // Without the app's code, only the CSS can pick the colours: no white flash in dark mode.
      await page.route(/\.js$/, (route) => route.abort())
      await page.goto("/")
      await expect(page.locator("body")).toHaveCSS("background-color", theme.page)
    })
  })
}

test("le thème suit un changement du système tant que le lecteur ne l'a pas basculé", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" })
  const origin = await open(page)
  await expectTheme(page, LIGHT)

  await page.emulateMedia({ colorScheme: "dark" })
  await expectTheme(page, DARK)
  await expect(page.locator("html")).toHaveClass(/dark/)
  await page.emulateMedia({ colorScheme: "light" })
  await expectTheme(page, LIGHT)

  await page.getByRole("button", { name: "Passer en thème sombre" }).click()
  await expectTheme(page, DARK)
  await page.emulateMedia({ colorScheme: "dark" })
  await page.emulateMedia({ colorScheme: "light" })
  await expectTheme(page, DARK)
  origin.expectNone()
})

test.describe("système en clair", () => {
  test.use({ colorScheme: "light" })

  test("la bascule de thème passe de clair à sombre et inversement, code compris", async ({ page }) => {
    const origin = await open(page)
    await expectTheme(page, LIGHT)

    await page.getByRole("button", { name: "Passer en thème sombre" }).click()
    await expectTheme(page, DARK)

    await page.getByRole("button", { name: "Passer en thème clair" }).click()
    await expectTheme(page, LIGHT)
    origin.expectNone()
  })
})

test.describe("système en sombre", () => {
  test.use({ colorScheme: "dark" })

  test("la bascule de thème passe de sombre à clair, code compris", async ({ page }) => {
    const origin = await open(page)
    await expectTheme(page, DARK)
    await page.getByRole("button", { name: "Passer en thème clair" }).click()
    await expectTheme(page, LIGHT)
    origin.expectNone()
  })
})
