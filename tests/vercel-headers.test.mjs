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

test("la configuration Vercel garde les en-têtes de sécurité et la CSP", () => {
  const config = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"))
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
