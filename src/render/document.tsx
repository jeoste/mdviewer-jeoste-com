import { MarkdownDocument } from "@comark/react"
import { parseMarkdown, type MarkdownDocument as ParsedDocument, type Node } from "comark"
import security from "comark/plugins/security"
import type { ReactNode } from "react"
import { RemoteImages, safeComponents } from "./safe"

// Pas de plugin HTML : le HTML brut et le JSX restent du texte (ADR 0001).
const plugins = [
  security({
    blockedTags: ["script", "style", "iframe", "object", "embed", "form"],
  }),
]

export type OpenedDocument = {
  title: string
  minutes: number
  body: ReactNode
}

let openedCount = 0

export async function openDocument(source: string): Promise<OpenedDocument> {
  const parsed = await parseMarkdown(source, { registerDefaultPlugins: false, plugins })
  return {
    title: documentTitle(parsed),
    minutes: readingMinutes(source),
    // A fresh key per Document blocks its Images distantes again.
    body: (
      <RemoteImages key={++openedCount}>
        <MarkdownDocument value={parsed} components={safeComponents} />
      </RemoteImages>
    ),
  }
}

function plainText(node: Node): string {
  if (typeof node === "string") return node
  const children = node.slice(2) as Node[]
  return children.map((child) => plainText(child)).join("")
}

function documentTitle(document: ParsedDocument): string {
  for (const node of document.nodes) {
    if (typeof node[0] === "string" && /^h[1-6]$/.test(node[0])) {
      const title = plainText(node).replace(/\s+/g, " ").trim()
      if (title) return title
    }
  }
  return "Sans titre"
}

const WORDS_PER_MINUTE = 230

function readingMinutes(source: string): number {
  return Math.max(1, Math.round(source.split(/\s+/).length / WORDS_PER_MINUTE))
}
