import { expect, type Page } from "@playwright/test"

export function watchOrigin(page: Page) {
  const leaked: string[] = []
  let allowed: string | null = null
  page.on("request", (request) => {
    const url = request.url()
    if (url.startsWith("data:") || url.startsWith("blob:")) return
    const origin = new URL(url).origin
    if (allowed === null) allowed = origin
    else if (origin !== allowed) leaked.push(url)
  })
  return {
    expectNone() {
      expect(leaked, leaked.join("\n")).toEqual([])
    },
  }
}
