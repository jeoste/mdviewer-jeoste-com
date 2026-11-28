import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { gzipSync } from "node:zlib"

// The home is what index.html loads; lazy chunks (shiki, its grammars) are left out.
const html = readFileSync(join("dist", "index.html"), "utf8")
const home = new Set([...html.matchAll(/(?:src|href)="\/assets\/([^"]+)"/g)].map((match) => match[1]))

const assets = join("dist", "assets")
let total = 0
for (const name of readdirSync(assets)) {
  const code = home.has(name) && (name.endsWith(".js") || name.endsWith(".css"))
  const homeFont = name.includes("latin-wght-normal") && name.endsWith(".woff2")
  if (!code && !homeFont) continue
  const bytes = readFileSync(join(assets, name))
  const size = code ? gzipSync(bytes).length : bytes.length
  total += size
  console.log(`${name}\t${size}`)
}

const limit = 300 * 1024
console.log(`accueil\t${total} octets gzip (limite ${limit})`)
if (total >= limit) process.exit(1)
