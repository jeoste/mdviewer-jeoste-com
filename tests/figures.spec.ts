import { expect, test, type Page } from "@playwright/test"
import { watchOrigin } from "./origin"

// The Figures of the prototype's demo Document (branch prototype/design, src/prototype/demo.md).
const demoFigures = `# Migration de l'API Commandes

::graph-stat
---
title: GAINS MESURÉS
items:
  - value: "4,2×"
    label: plus rapide
    hint: p50, 1 200 ms → 285 ms
  - value: "0"
    label: expiration
    hint: sur 30 jours de test
  - value: "−38 %"
    label: bande passante
    hint: réponses compressées
---
::

::graph-diff
---
title: CHAMPS DE LA RÉPONSE
rows:
  - label: next_cursor
    value: ajouté
    sign: "+"
  - label: total_amount_cents
    value: ajouté
    sign: "+"
  - label: total_amount
    value: retiré
    sign: "-"
---
::

::graph-timeline
---
title: BASCULE
events:
  - date: 2 déc.
    label: v2 ouverte en recette
    state: done
  - date: 6 janv.
    label: gel des évolutions v1
    state: now
  - date: 15 janv.
    label: bascule production
    state: next
---
::

::graph-meter
---
title: INTÉGRATEURS MIGRÉS
value: 0.64
ticks: 28
caption: 16 sur 25
---
::
`

const unknownFigure = `# Points ouverts

Une figure au nom inconnu doit s'afficher sans casser la page :

::graph-inconnu
---
title: TEST
---
::

La suite du Document reste lisible.
`

const invalidYaml = `# Avancement

::graph-meter
---
title: [oops
value: : :
---
::

La suite du Document reste lisible.
`

// Figures without a dash in their name, and a misspelt one.
const undashed = `# Rappel

::callout
Penser à sauvegarder.
::

::calout
Faute de frappe.
::
`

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

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
})

test("les Figures stat, diff, timeline et meter du Document de démo sont rendues", async ({ page }) => {
  const origin = await visit(page)
  await paste(page, demoFigures)

  const stat = page.getByRole("figure", { name: "GAINS MESURÉS" })
  await expect(stat.getByText("4,2×")).toBeVisible()
  await expect(stat.getByText("bande passante")).toBeVisible()

  const diff = page.getByRole("figure", { name: "CHAMPS DE LA RÉPONSE" })
  await expect(diff.getByText("next_cursor")).toBeVisible()
  await expect(diff.getByText("total_amount", { exact: true })).toBeVisible()

  const timeline = page.getByRole("figure", { name: "BASCULE" })
  await expect(timeline.getByText("gel des évolutions v1")).toBeVisible()
  await expect(timeline.getByText("15 janv.")).toBeVisible()

  const meter = page.getByRole("figure", { name: "INTÉGRATEURS MIGRÉS" })
  await expect(meter.getByText("64%")).toBeVisible()
  await expect(meter.getByText("16 sur 25", { exact: true })).toBeVisible()

  await expect(page.getByText("Figure non reconnue")).toHaveCount(0)
  origin.expectNone()
})

test("une Figure au nom inconnu s'affiche en Figure non reconnue avec ses attributs", async ({ page }) => {
  const origin = await visit(page)
  await paste(page, unknownFigure)

  const figure = page.getByText("Figure non reconnue").locator("..")
  await expect(figure).toBeVisible()
  await expect(figure).toContainText("graph-inconnu")
  await expect(figure).toContainText("TEST")
  await expect(page.getByRole("heading", { name: "Points ouverts" })).toBeVisible()
  await expect(page.getByText("La suite du Document reste lisible.")).toBeVisible()
  origin.expectNone()
})

test("une Figure au YAML invalide s'affiche en Figure non reconnue sans casser la page", async ({ page }) => {
  const origin = await visit(page)
  await paste(page, invalidYaml)

  const figure = page.getByText("Figure non reconnue").locator("..")
  await expect(figure).toBeVisible()
  await expect(figure).toContainText("graph-meter")
  await expect(page.getByRole("heading", { name: "Avancement" })).toBeVisible()
  await expect(page.getByText("La suite du Document reste lisible.")).toBeVisible()
  origin.expectNone()
})

test("les Figures suivent le thème sombre sans changer les couleurs du texte", async ({ page }) => {
  const origin = await visit(page)
  await paste(page, demoFigures)
  const meter = page.getByRole("figure", { name: "INTÉGRATEURS MIGRÉS" })
  await expect(meter).toBeVisible()
  const muted = () => meter.getByText("16 sur 25", { exact: true }).evaluate((node) => getComputedStyle(node).color)
  const light = await muted()

  await page.getByRole("button", { name: "Passer en thème sombre" }).click()
  // figures.css must not redefine the theme tokens (--foreground) of theme.css.
  await expect(page.locator("body")).toHaveCSS("color", "rgb(237, 237, 237)")
  await expect(page.getByRole("heading", { name: "Migration de l'API Commandes" })).toHaveCSS("color", "rgb(237, 237, 237)")
  await expect.poll(muted).not.toBe(light)
  origin.expectNone()
})

test("une Figure sans tiret est rendue et une Figure mal orthographiée est signalée", async ({ page }) => {
  const origin = await visit(page)
  await paste(page, undashed)

  await expect(page.getByText("Penser à sauvegarder.")).toBeVisible()
  const unknown = page.getByText("Figure non reconnue").locator("..")
  await expect(unknown).toHaveCount(1)
  await expect(unknown).toContainText("calout")
  await expect(page.locator("calout")).toHaveCount(0)
  await expect(page.locator("callout")).toHaveCount(0)
  origin.expectNone()
})

test("une Figure lit encore le tableau Markdown qu'elle contient", async ({ page }) => {
  const origin = await visit(page)
  await paste(page, ["# Suivi", "", "::graph-table", "| Équipe | Coût |", "| --- | --- |", "| Alpha | 12 |", "| Beta | 30 |", "::"].join("\n"))
  const figure = page.locator("article figure")
  await expect(figure.getByRole("cell", { name: "Alpha" })).toBeVisible()
  await expect(figure.locator(".table-scroll")).toHaveCount(0)
  origin.expectNone()
})
