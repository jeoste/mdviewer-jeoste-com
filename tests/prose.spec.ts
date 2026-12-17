import { expect, test, type Page } from "@playwright/test"
import { watchOrigin } from "./origin"

const code = [
  "# Exemple",
  "",
  "```ts",
  'const greeting: string = "bonjour"',
  "export function hello(count: number) {",
  "  return greeting.repeat(count)",
  "}",
  "```",
].join("\n")

const alerts = [
  "# Alertes",
  "",
  "> [!NOTE]",
  "> Une note.",
  "",
  "> [!TIP]",
  "> Une astuce.",
  "",
  "> [!IMPORTANT]",
  "> Un point important.",
  "",
  "> [!WARNING]",
  "> Un avertissement.",
  "",
  "> [!CAUTION]",
  "> Une mise en garde.",
  "",
  "> Une citation ordinaire.",
].join("\n")

const tableAndTasks = [
  "# Avancement",
  "",
  "| Élément | v1 | v2 |",
  "| --- | --- | --- |",
  "| Pagination | aucune | curseur |",
  "| Dates | locales | ISO 8601 |",
  "",
  "- [x] Documentation publiée",
  "- [ ] Bascule DNS",
].join("\n")

async function paste(page: Page, text: string) {
  await page.evaluate(async (value) => {
    await navigator.clipboard.writeText(value)
  }, text)
  await page.locator("body").press("ControlOrMeta+v")
}

async function visit(page: Page) {
  const origin = watchOrigin(page)
  const scripts: string[] = []
  page.on("request", (request) => {
    if (request.resourceType() === "script") scripts.push(new URL(request.url()).pathname)
  })
  await page.goto("/")
  return { origin, scripts }
}

function tokenColors(page: Page) {
  return page
    .locator("article pre code span:not(.line)")
    .evaluateAll((spans) => [...new Set(spans.map((span) => getComputedStyle(span).color))])
}

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
})

test("un bloc de code avec langage est coloré, en thème clair comme sombre", async ({ page }) => {
  const { origin } = await visit(page)
  await paste(page, code)
  await expect(page.locator("article pre")).toContainText('const greeting: string = "bonjour"')

  await expect.poll(async () => (await tokenColors(page)).length).toBeGreaterThan(2)
  const light = await tokenColors(page)

  await page.getByRole("button", { name: "Passer en thème sombre" }).click()
  await expect(page.locator("html")).toHaveClass(/dark/)
  const dark = await tokenColors(page)
  expect(dark.length).toBeGreaterThan(2)
  expect(dark).not.toEqual(light)
  origin.expectNone()
})

test("la coloration et ses langages ne se chargent que si le Document en contient", async ({ page }) => {
  const { origin, scripts } = await visit(page)
  await paste(page, tableAndTasks)
  await expect(page.getByRole("table")).toBeVisible()
  expect(scripts.filter((path) => /shiki|typescript|python/.test(path))).toEqual([])

  await paste(page, code)
  await expect.poll(async () => (await tokenColors(page)).length).toBeGreaterThan(2)
  expect(scripts.some((path) => /typescript/.test(path))).toBe(true)
  expect(scripts.filter((path) => /python/.test(path))).toEqual([])
  origin.expectNone()
})

test("chaque alerte GitHub s'affiche en encadré avec son libellé français", async ({ page }) => {
  const { origin } = await visit(page)
  await paste(page, alerts)

  const expected = [
    ["Note", "Une note."],
    ["Astuce", "Une astuce."],
    ["Important", "Un point important."],
    ["Attention", "Un avertissement."],
    ["Prudence", "Une mise en garde."],
  ]
  const boxes = page.getByRole("note")
  await expect(boxes).toHaveCount(expected.length)
  for (const [index, [label, text]] of expected.entries()) {
    const box = boxes.nth(index)
    await expect(box).toHaveAccessibleName(label)
    await expect(box).toContainText(text)
    await expect(box).not.toContainText(/\[!/)
    await expect(box).toHaveCSS("border-top-style", "solid")
  }
  await expect(page.locator("blockquote", { hasText: "Une citation ordinaire." })).not.toHaveAttribute("role", "note")
  origin.expectNone()
})

test("les tableaux GFM et les listes de tâches sont rendus au style Geist", async ({ page }) => {
  const { origin } = await visit(page)
  await paste(page, tableAndTasks)

  const table = page.getByRole("table")
  await expect(table.getByRole("columnheader", { name: "Élément" })).toBeVisible()
  await expect(table.getByRole("row")).toHaveCount(3)
  await expect(table.getByRole("cell", { name: "ISO 8601" })).toBeVisible()
  await expect(table).toHaveCSS("border-top-style", "solid")
  await expect(table).toHaveCSS("border-top-left-radius", /^[1-9]/)

  const done = page.getByRole("listitem").filter({ hasText: "Documentation publiée" }).getByRole("checkbox")
  const todo = page.getByRole("listitem").filter({ hasText: "Bascule DNS" }).getByRole("checkbox")
  await expect(done).toBeChecked()
  await expect(todo).not.toBeChecked()
  await expect(done).toBeDisabled()
  await expect(page.getByRole("listitem").filter({ hasText: "Bascule DNS" })).toHaveCSS("list-style-type", "none")
  origin.expectNone()
})

for (const width of [390, 1024, 1440]) {
  test(`à ${width} px, un tableau large et de longs noms restent dans leur colonne`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const { origin } = await visit(page)
    const name = "COMMANDE_srv_notification_client_modele"
    const columns = Array.from({ length: 12 }, (_, index) => `Colonne${index}`)
    await paste(
      page,
      [
        "# Livrables",
        "",
        `### 3. ${name}`,
        "",
        "| Objet | Rôle | Schéma | XML importable |",
        "| --- | --- | --- | --- |",
        `| \`${name}\` | Modèle du service | validé | **oui**, \`export/INTERFACE/${name}_v1.xml\` |`,
        "",
        `| ${columns.join(" | ")} |`,
        `|${" --- |".repeat(columns.length)}`,
        `| ${columns.join(" | ")} |`,
      ].join("\n"),
    )
    await expect(page.getByRole("table")).toHaveCount(2)

    const overflow = (selector: string) =>
      page.locator(selector).evaluateAll((elements) => elements.map((element) => element.scrollWidth - element.clientWidth))
    expect(await overflow("html, article, .toc")).toEqual([0, 0, 0])
    const [paths, columnsTable] = await overflow(".table-scroll")
    if (width > 390) expect(paths).toBe(0)
    expect(columnsTable).toBeGreaterThan(0)
    origin.expectNone()
  })
}
