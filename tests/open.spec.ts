import { expect, test, type Page } from "@playwright/test"
import { watchOrigin } from "./origin"

async function visit(page: Page) {
  const origin = watchOrigin(page)
  await page.goto("/")
  return origin
}

async function dispatchFileDrag(page: Page, type: "dragenter" | "dragleave" | "drop", name: string, content: string) {
  await page.evaluate(
    ({ type, name, content }) => {
      const data = new DataTransfer()
      data.items.add(new File([content], name, { type: "text/plain" }))
      document.body.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data }))
    },
    { type, name, content },
  )
}

function dropFile(page: Page, name: string, content: string) {
  return dispatchFileDrag(page, "drop", name, content)
}

test("la zone de dépôt change d'apparence au survol d'un fichier", async ({ page }) => {
  await visit(page)
  const zone = page.getByRole("region", { name: "Dépôt" })
  await expect(zone).toHaveCSS("border-top-color", "rgb(229, 229, 229)")
  await dispatchFileDrag(page, "dragenter", "survol.md", "x")
  await expect(zone).toHaveCSS("border-top-color", "rgb(23, 23, 23)")
  await dispatchFileDrag(page, "dragleave", "survol.md", "x")
  await expect(zone).toHaveCSS("border-top-color", "rgb(229, 229, 229)")
})

test("le bouton Ouvrir ouvre le sélecteur et affiche le Document", async ({ page }) => {
  const origin = await visit(page)
  const chooser = page.waitForEvent("filechooser")
  await page.getByRole("button", { name: "Ouvrir" }).click()
  await (await chooser).setFiles("tests/fixtures/notes.md")

  await expect(page.getByRole("banner").getByText("notes.md")).toBeVisible()
  await expect(page.getByRole("heading", { name: "Notes" })).toBeVisible()
  await expect(page.getByText("Contenu choisi.")).toBeVisible()
  origin.expectNone()
})

test("⌘O et Ctrl+O ouvrent le sélecteur", async ({ page }) => {
  const origin = await visit(page)
  await page.locator("body").click()
  for (const shortcut of ["Control+o", "Meta+o"]) {
    const chooser = page.waitForEvent("filechooser")
    await page.keyboard.press(shortcut)
    await (await chooser).setFiles("tests/fixtures/notes.md")
    await expect(page.getByRole("banner").getByText("notes.md")).toBeVisible()
  }
  origin.expectNone()
})

test("depuis la lecture, déposer, ⌘O ou ⌘V remplace le Document", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  const origin = await visit(page)

  await dropFile(page, "premier.md", "# Premier\n\nAncien texte.")
  await expect(page.getByRole("banner").getByText("premier.md", { exact: true })).toBeVisible()

  await dropFile(page, "second.md", "# Second\n\nNouveau texte.")
  await expect(page.getByRole("banner").getByText("second.md", { exact: true })).toBeVisible()
  await expect(page.getByText("Ancien texte.")).toHaveCount(0)
  await expect(page.getByText("Nouveau texte.")).toBeVisible()

  await page.evaluate(async (value) => {
    await navigator.clipboard.writeText(value)
  }, "# Collé\n\nTexte collé.")
  await page.locator("body").press("ControlOrMeta+v")
  await expect(page.getByRole("banner").getByText("Collé", { exact: true })).toBeVisible()
  await expect(page.getByRole("banner").getByText("second.md")).toHaveCount(0)
  await expect(page.getByText("Texte collé.")).toBeVisible()

  const chooser = page.waitForEvent("filechooser")
  await page.keyboard.press("Control+o")
  await (await chooser).setFiles("tests/fixtures/autre.txt")
  await expect(page.getByRole("banner").getByText("autre.txt", { exact: true })).toBeVisible()
  await expect(page.getByText("Texte du second fichier.")).toBeVisible()
  await expect(page.getByText("Texte collé.")).toHaveCount(0)
  await expect(page.getByRole("banner").getByText("Sans titre")).toHaveCount(0)
  origin.expectNone()
})

test("un autre type de fichier ne s'ouvre pas", async ({ page }) => {
  await visit(page)
  await dropFile(page, "photo.png", "pas un document")
  await expect(page.getByRole("heading", { name: "Lire du markdown, joliment." })).toBeVisible()
  await expect(page.getByRole("banner")).toHaveCount(0)

  await dropFile(page, "note.md", "# Note\n\nReste ouvert.")
  await dropFile(page, "photo.png", "pas un document")
  await expect(page.getByRole("banner").getByText("note.md", { exact: true })).toBeVisible()
  await expect(page.getByText("Reste ouvert.")).toBeVisible()
})

test("déposer un fichier .md l'ouvre sous son nom", async ({ page }) => {
  const origin = await visit(page)
  await expect(page.getByRole("heading", { name: "Lire du markdown, joliment." })).toBeVisible()
  await expect(page.getByText("Le Document reste dans votre navigateur.")).toBeVisible()

  await dropFile(page, "bilan.md", "# Bilan\n\nTexte du fichier.")

  const bar = page.getByRole("banner")
  await expect(bar.getByText("bilan.md")).toBeVisible()
  await expect(page.getByRole("heading", { name: "Bilan" })).toBeVisible()
  await expect(page.getByText("Texte du fichier.")).toBeVisible()
  origin.expectNone()
})

test("déposer un .markdown, un .mdx ou un .txt l'ouvre sous son nom", async ({ page }) => {
  const origin = await visit(page)

  await dropFile(page, "note.markdown", "# Note\n\nFormat markdown.")
  await expect(page.getByRole("banner").getByText("note.markdown")).toBeVisible()

  await dropFile(page, "page.mdx", "# Page\n\nFormat mdx.")
  await expect(page.getByRole("banner").getByText("page.mdx")).toBeVisible()
  await expect(page.getByText("Format markdown.")).toHaveCount(0)

  await dropFile(page, "brut.txt", "Format texte.")
  await expect(page.getByRole("banner").getByText("brut.txt")).toBeVisible()
  await expect(page.getByText("Format texte.")).toBeVisible()
  await expect(page.getByRole("banner").getByText("Sans titre")).toHaveCount(0)
  origin.expectNone()
})

test("le nom mdviewer de la barre ramène à l'accueil, d'où l'on rouvre un Document", async ({ page }) => {
  const origin = await visit(page)
  await dropFile(page, "premier.md", "# Premier")
  await expect(page.getByRole("heading", { name: "Premier" })).toBeVisible()

  await page.getByRole("button", { name: "Accueil" }).click()
  await expect(page.getByRole("region", { name: "Dépôt" })).toBeVisible()
  await expect(page.getByRole("region", { name: "Récents" }).getByRole("button", { name: /premier\.md/ })).toBeVisible()

  await dropFile(page, "second.md", "# Second")
  await expect(page.getByRole("heading", { name: "Second" })).toBeVisible()
  origin.expectNone()
})

test("la page déclare une favicon servie par le site", async ({ page }) => {
  await visit(page)
  const href = await page.locator('link[rel="icon"]').getAttribute("href")
  const response = await page.request.get(href!)
  expect(response.ok()).toBe(true)
  expect(response.headers()["content-type"]).toContain("image/svg+xml")
})
