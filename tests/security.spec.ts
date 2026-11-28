import { expect, test, type Page } from "@playwright/test"
import { watchOrigin } from "./origin"

const EVIL = "evil.example"

// Every way found so far for a Document to reach another site or run code without a click.
const trapped = `# Document piégé

<script>window.__pwned = true</script>

<Stat value={42} />

[Cliquez ici](javascript:window.__pwned=true)

:img{src="/x.png" srcset="https://${EVIL}/a.png 1x"}

:input{type="image" src="https://${EVIL}/b.png"}

:video{poster="https://${EVIL}/c.png"}

:video{src="https://${EVIL}/v.mp4"}

::picture
:source{srcset="https://${EVIL}/d.png"}
::

:span{style="background-image:url(https://${EVIL}/e.png)"}

:meta{http-equiv="refresh" content="0;url=https://${EVIL}/x"}

::callout
:span{style="background-image:url(https://${EVIL}/f.png)"}
::

La fin du Document.
`

async function paste(page: Page, text: string) {
  await page.evaluate(async (value) => {
    await navigator.clipboard.writeText(value)
  }, text)
  await page.locator("body").press("ControlOrMeta+v")
}

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
})

test("un Document piégé ne fait aucune requête hors origine et n'exécute rien", async ({ page }) => {
  // Answers instead of the remote site, so the test never leaves the machine.
  await page.route((url) => url.host === EVIL, (route) => route.abort())
  const origin = watchOrigin(page)
  await page.goto("/")
  const home = page.url()
  await paste(page, trapped)

  await expect(page.getByText("La fin du Document.")).toBeVisible()
  await expect(page.getByText("window.__pwned = true")).toBeVisible()
  await expect(page.getByText("<Stat value={42} />")).toBeVisible()
  await page.waitForLoadState("networkidle")

  expect(page.url()).toBe(home)
  await expect(page.locator("head meta[http-equiv]")).toHaveCount(0)
  await expect(page.locator("[srcset], [poster], video, picture, source")).toHaveCount(0)
  await expect(page.locator('a[href^="javascript"]')).toHaveCount(0)
  const styledUrls = await page.evaluate(() =>
    [...document.querySelectorAll("[style]")].filter((element) => element.getAttribute("style")?.includes("url(")).length,
  )
  expect(styledUrls).toBe(0)
  expect(await page.evaluate(() => (window as Window & { __pwned?: boolean }).__pwned)).toBeUndefined()
  origin.expectNone()
})
