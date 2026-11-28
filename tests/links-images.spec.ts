import { expect, test, type Page } from "@playwright/test"
import { watchOrigin } from "./origin"

const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
const REMOTE_HOST = "images.example.test"
const REMOTE_IMAGE = '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>'

async function paste(page: Page, text: string) {
  await page.evaluate(async (value) => {
    await navigator.clipboard.writeText(value)
  }, text)
  await page.locator("body").press("ControlOrMeta+v")
}

async function visit(page: Page) {
  const origin = watchOrigin(page)
  await page.goto("/")
  return origin
}

function watchRemote(page: Page) {
  const requests: string[] = []
  page.on("request", (request) => {
    if (new URL(request.url()).host === REMOTE_HOST) requests.push(request.url())
  })
  return requests
}

// Stands in for the remote site, so the test never leaves the machine.
const serveRemoteImages = (page: Page) =>
  page.route(
    (url) => url.host === REMOTE_HOST,
    (route) => route.fulfill({ contentType: "image/svg+xml", body: REMOTE_IMAGE }),
  )

const loaded = (page: Page, alt: string) =>
  page.getByRole("img", { name: alt }).evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
})

test("un lien javascript: d'un Document n'est pas un lien actif", async ({ page }) => {
  const origin = await visit(page)
  await paste(page, "# Liens\n\n[Cliquez ici](javascript:window.__clicked=true)\n")
  await expect(page.getByText("Cliquez ici")).toBeVisible()
  await expect(page.getByRole("link", { name: "Cliquez ici" })).toHaveCount(0)
  await expect(page.locator('a[href^="javascript"]')).toHaveCount(0)
  await page.getByText("Cliquez ici").click()
  expect(await page.evaluate(() => (window as Window & { __clicked?: boolean }).__clicked)).toBeUndefined()
  origin.expectNone()
})

test("un lien externe s'ouvre dans un nouvel onglet sans transmettre l'adresse", async ({ page }) => {
  const origin = await visit(page)
  await paste(page, "# Liens\n\n[Le site](https://example.com/page) et [la section](#liens)\n")
  const external = page.getByRole("link", { name: "Le site" })
  await expect(external).toHaveAttribute("href", "https://example.com/page")
  await expect(external).toHaveAttribute("target", "_blank")
  await expect(external).toHaveAttribute("rel", "noopener noreferrer")
  await expect(page.getByRole("link", { name: "la section" })).not.toHaveAttribute("target", "_blank")
  origin.expectNone()
})

test("un lien mailto: ou tel: ne s'ouvre pas dans un nouvel onglet", async ({ page }) => {
  const origin = await visit(page)
  await paste(page, "# Contact\n\n[Écrire](mailto:camille@example.com) ou [appeler](tel:+33100000000)\n")
  for (const name of ["Écrire", "appeler"]) {
    const link = page.getByRole("link", { name })
    await expect(link).toHaveAttribute("href", /^(mailto|tel):/)
    await expect(link).not.toHaveAttribute("target", "_blank")
  }
  origin.expectNone()
})

test("une adresse nue devient un lien externe sûr", async ({ page }) => {
  const origin = await visit(page)
  await paste(page, "# Liens\n\nVoir https://example.com/doc pour le détail.\n")
  const link = page.getByRole("link", { name: "https://example.com/doc" })
  await expect(link).toHaveAttribute("href", "https://example.com/doc")
  await expect(link).toHaveAttribute("target", "_blank")
  await expect(link).toHaveAttribute("rel", "noopener noreferrer")
  origin.expectNone()
})

test("une Image distante reste bloquée jusqu'au clic sur Charger les images", async ({ page }) => {
  await serveRemoteImages(page)
  const remote = watchRemote(page)
  const origin = await visit(page)
  await paste(
    page,
    [
      "# Images",
      "",
      `![Un chat](https://${REMOTE_HOST}/chat.png)`,
      "",
      `![Un chien](http://${REMOTE_HOST}/chien.png)`,
    ].join("\n"),
  )

  await expect(page.getByText("Image distante bloquée")).toHaveCount(2)
  await expect(page.getByRole("img", { name: "Un chat" })).toHaveCount(0)
  await page.waitForLoadState("networkidle")
  expect(remote).toEqual([])
  origin.expectNone()

  await page.getByRole("button", { name: "Charger les images" }).first().click()
  await expect(page.getByText("Image distante bloquée")).toHaveCount(0)
  await expect.poll(() => loaded(page, "Un chat")).toBe(true)
  await expect.poll(() => loaded(page, "Un chien")).toBe(true)
})

test("une image data: s'affiche sans action", async ({ page }) => {
  const origin = await visit(page)
  await paste(page, `# Images\n\n![Un point](data:image/png;base64,${PIXEL})\n`)
  await expect.poll(() => loaded(page, "Un point")).toBe(true)
  await expect(page.getByText("Image distante bloquée")).toHaveCount(0)
  origin.expectNone()
})

test("un nouveau Document bloque de nouveau ses Images distantes", async ({ page }) => {
  await serveRemoteImages(page)
  await visit(page)
  await paste(page, `# Premier\n\n![Un chat](https://${REMOTE_HOST}/chat.png)\n`)
  await page.getByRole("button", { name: "Charger les images" }).click()
  await expect.poll(() => loaded(page, "Un chat")).toBe(true)

  const remote = watchRemote(page)
  await paste(page, `# Second\n\n![Un oiseau](https://${REMOTE_HOST}/oiseau.png)\n`)
  await expect(page.getByRole("banner").getByText("Second")).toBeVisible()
  await expect(page.getByText("Image distante bloquée")).toHaveCount(1)
  expect(remote).toEqual([])
})
