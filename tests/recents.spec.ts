import { expect, test, type Page } from "@playwright/test"
import { watchOrigin } from "./origin"

// "# Bilan\n\nOk." is 12 bytes. The size shown is that count, not a recomputed format.
const bilan = "# Bilan\n\nOk."

async function visit(page: Page) {
  const origin = watchOrigin(page)
  await page.goto("/")
  return origin
}

function recentItems(page: Page) {
  return page.getByRole("region", { name: "Récents" }).getByRole("listitem")
}

async function dropFile(page: Page, name: string, content: string) {
  await page.evaluate(
    ({ name, content }) => {
      const data = new DataTransfer()
      data.items.add(new File([content], name, { type: "text/plain" }))
      document.body.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: data }))
    },
    { name, content },
  )
}

test("un Document ouvert apparaît en tête des Récents et y reste après rechargement", async ({ page }) => {
  const origin = await visit(page)
  await dropFile(page, "bilan.md", bilan)
  await expect(page.getByRole("banner").getByText("bilan.md", { exact: true })).toBeVisible()

  await page.goto("/")
  const item = page.getByRole("region", { name: "Récents" }).getByRole("button", { name: /bilan\.md/ })
  await expect(item).toBeVisible()
  await expect(item).toContainText("12 o")
  await expect(item).toContainText("à l'instant")

  await item.click()
  await expect(page.getByRole("banner").getByText("bilan.md", { exact: true })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Bilan" })).toBeVisible()
  await expect(page.getByText("Ok.")).toBeVisible()
  origin.expectNone()
})

test("rouvrir un fichier sous le même nom remplace l'entrée et la remonte en tête", async ({ page }) => {
  const origin = await visit(page)
  await dropFile(page, "ancien.md", "# Ancien\n\nPremier.")
  await expect(page.getByRole("banner").getByText("ancien.md", { exact: true })).toBeVisible()
  await dropFile(page, "note.md", "# Note\n\nAncien contenu.")
  await expect(page.getByText("Ancien contenu.")).toBeVisible()
  await dropFile(page, "autre.md", "# Autre\n\nEntre.")
  await expect(page.getByRole("banner").getByText("autre.md", { exact: true })).toBeVisible()
  await dropFile(page, "note.md", "# Note\n\nNouveau contenu.")
  await expect(page.getByText("Nouveau contenu.")).toBeVisible()

  await page.goto("/")
  const items = recentItems(page)
  await expect(items).toHaveCount(3)
  await expect(items.first()).toContainText("note.md")
  await expect(items.filter({ hasText: "note.md" })).toHaveCount(1)
  await expect(items.filter({ hasText: "ancien.md" })).toHaveCount(1)

  await items.first().getByRole("button").click()
  await expect(page.getByRole("banner").getByText("note.md", { exact: true })).toBeVisible()
  await expect(page.getByText("Nouveau contenu.")).toBeVisible()
  await expect(page.getByText("Ancien contenu.")).toHaveCount(0)
  origin.expectNone()
})

test("au-delà de 10 Documents, le plus ancien disparaît", async ({ page }) => {
  const origin = await visit(page)
  for (let n = 1; n <= 11; n += 1) {
    const name = `doc-${String(n).padStart(2, "0")}.md`
    await dropFile(page, name, `# Doc ${n}\n\nTexte ${n}.`)
    await expect(page.getByRole("banner").getByText(name, { exact: true })).toBeVisible()
  }

  await page.goto("/")
  const items = recentItems(page)
  await expect(items).toHaveCount(10)
  await expect(items.first()).toContainText("doc-11.md")
  await expect(items.filter({ hasText: "doc-01.md" })).toHaveCount(0)
  await expect(items.filter({ hasText: "doc-02.md" })).toHaveCount(1)
  origin.expectNone()
})

test("« Tout effacer » vide la liste, y compris après rechargement", async ({ page }) => {
  const origin = await visit(page)
  await dropFile(page, "un.md", "# Un\n\nA.")
  await expect(page.getByRole("banner").getByText("un.md", { exact: true })).toBeVisible()
  await dropFile(page, "deux.md", "# Deux\n\nB.")
  await expect(page.getByRole("banner").getByText("deux.md", { exact: true })).toBeVisible()

  await page.goto("/")
  await expect(recentItems(page)).toHaveCount(2)
  await page.getByRole("button", { name: "Tout effacer" }).click()
  await expect(page.getByRole("region", { name: "Récents" })).toHaveCount(0)

  await page.goto("/")
  await expect(page.getByRole("heading", { name: "Lire du markdown, joliment." })).toBeVisible()
  await expect(page.getByRole("region", { name: "Récents" })).toHaveCount(0)
  origin.expectNone()
})

test("avec un stockage indisponible, ouvrir et lire un Document fonctionne", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", {
      configurable: true,
      get() {
        return undefined
      },
    })
  })
  const origin = await visit(page)
  await dropFile(page, "bilan.md", bilan)
  await expect(page.getByRole("banner").getByText("bilan.md", { exact: true })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Bilan" })).toBeVisible()
  await expect(page.getByText("Ok.")).toBeVisible()

  await page.goto("/")
  await expect(page.getByRole("heading", { name: "Lire du markdown, joliment." })).toBeVisible()
  await expect(page.getByRole("region", { name: "Récents" })).toHaveCount(0)
  origin.expectNone()
})

test("une base qui ne répond pas n'empêche pas d'ouvrir un Document", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", {
      configurable: true,
      get() {
        return {
          open() {
            return {}
          },
        }
      },
    })
  })
  const origin = await visit(page)
  await dropFile(page, "bilan.md", bilan)
  await expect(page.getByRole("banner").getByText("bilan.md", { exact: true })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Bilan" })).toBeVisible()
  await expect(page.getByText("Ok.")).toBeVisible()
  origin.expectNone()
})
