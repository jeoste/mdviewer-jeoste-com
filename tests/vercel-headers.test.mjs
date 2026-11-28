import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "connect-src 'self'",
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ")

const SECURITY_HEADERS = {
  "Content-Security-Policy": CSP,
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy":
    "accelerometer=(), autoplay=(), camera=(), display-capture=(), encrypted-media=(), fullscreen=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), midi=(), payment=(), picture-in-picture=(), publickey-credentials-get=(), usb=()",
  "Cross-Origin-Opener-Policy": "same-origin",
}

const IMMUTABLE = "public, max-age=31536000, immutable"
const config = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"))

test("la configuration Vercel garde les en-têtes de sécurité et la CSP", () => {
  const groups = config.headers ?? []
  const catchAll = groups.find((group) => group.source === "/(.*)")
  assert.ok(catchAll, "le groupe /(.*) manque")

  const headers = new Map(catchAll.headers.map((header) => [header.key, header.value]))
  for (const [key, expected] of Object.entries(SECURITY_HEADERS)) {
    assert.equal(headers.get(key), expected, key)
  }

  for (const group of groups) {
    for (const header of group.headers ?? []) {
      if (!(header.key in SECURITY_HEADERS)) continue
      assert.equal(header.value, SECURITY_HEADERS[header.key], `${group.source} ${header.key}`)
    }
  }
})

test("les fichiers versionnés sont en cache immutable d'un an, pas la page HTML", () => {
  // shortcut: lit chaque `source` Vercel comme une regex, faux pour les paramètres nommés (`:file*`) ; passer à path-to-regexp le jour où il en apparaît un
  const cacheOf = (path) =>
    (config.headers ?? [])
      .filter((group) => new RegExp(`^${group.source}$`).test(path))
      .flatMap((group) => group.headers)
      .find((header) => header.key === "Cache-Control")?.value

  assert.equal(cacheOf("/assets/index-a1b2c3.js"), IMMUTABLE)
  assert.equal(cacheOf("/assets/geist-latin-wght-normal-a1b2c3.woff2"), IMMUTABLE)
  assert.equal(cacheOf("/"), undefined, "la page HTML garde le cache par défaut de Vercel (max-age=0)")
  assert.equal(cacheOf("/index.html"), undefined)
})

// Ne tourne qu'avec LIVE_URL : voir « Déploiement » dans le README.
test("la réponse en ligne porte les en-têtes de sécurité et le bon cache", { skip: !process.env.LIVE_URL }, async () => {
  const page = await fetch(process.env.LIVE_URL)
  assert.equal(page.status, 200)
  for (const [key, expected] of Object.entries(SECURITY_HEADERS)) {
    assert.equal(page.headers.get(key), expected, key)
  }
  assert.match(page.headers.get("cache-control"), /max-age=0/)

  const html = await page.text()
  const asset = html.match(/\/assets\/[^"]+\.js/)?.[0]
  assert.ok(asset, "aucun script versionné dans la page")
  const script = await fetch(new URL(asset, process.env.LIVE_URL))
  assert.equal(script.status, 200)
  assert.equal(script.headers.get("cache-control"), IMMUTABLE)
})
