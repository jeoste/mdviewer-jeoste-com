import { MarkdownDocument } from "@comark/react"
import { parseMarkdown, type MarkdownDocument as ParsedDocument, type Node } from "comark"
import alert from "comark/plugins/alert"
import components from "comark/plugins/components"
import frontmatter from "comark/plugins/frontmatter"
import linkify from "comark/plugins/linkify"
import math from "comark/plugins/math"
import mermaid from "comark/plugins/mermaid"
import security from "comark/plugins/security"
import taskList from "comark/plugins/task-list"
import toc from "comark/plugins/toc"
import type { ReactNode } from "react"
import { Quote } from "./alert"
import { allowlist, hasFigure } from "./allowlist"
import { figures, loadFigures } from "./figures"
import { highlightCode } from "./highlight"
import { lazyBlocks } from "./lazy-blocks"
import "./prose.css"
import { RemoteImages, safeComponents } from "./safe"
import { ScrollTable } from "./scroll-table"

// Pas de plugin HTML : le HTML brut et le JSX restent du texte (ADR 0001).
// No attributes() either: every attribute a Document could write is more attack surface.
const plugins = [
  // The YAML header is metadata: neither shown nor in the table of contents.
  frontmatter(),
  // Bare URLs become links, rendered by SafeLink like any other.
  linkify(),
  // depth counts from h2: 2 keeps h2 and h3.
  toc({ depth: 2, searchDepth: 3 }),
  alert(),
  taskList(),
  // Alerts need the inline [span] syntax of components() to read their [!NOTE] marker.
  components(),
  math(),
  mermaid(),
  // After components(): it wraps components()' YAML rule.
  figures(),
  // Only allowlisted elements and attributes reach the page (ADR 0001, 0002).
  allowlist(),
  // Still rejects javascript: and on* in Figure data and in the frontmatter.
  security(),
]

export type OpenedDocument = {
  title: string
  heading: string
  minutes: number
  source: string
  body: ReactNode
  toc: TocLink[]
}

export type TocLink = { id: string; text: string; depth: number; children?: TocLink[] }

const flatToc = (links: TocLink[]): TocLink[] => links.flatMap((link) => [link, ...flatToc(link.children ?? [])])

// One map for every renderer override: safe links and images, alerts, scrollable tables, lazy maths and diagrams.
// A Document with a Figure adds the lazy mdxcn components to it.
const documentComponents = { ...safeComponents, blockquote: Quote, table: ScrollTable, ...lazyBlocks }

let openedCount = 0

export async function openDocument(source: string): Promise<OpenedDocument> {
  const parsed = await highlightCode(await parseMarkdown(source, { registerDefaultPlugins: false, plugins }))
  const figureRenderer = hasFigure(parsed.nodes) ? await loadFigures() : undefined
  const heading = documentTitle(parsed)
  return {
    title: heading,
    heading,
    minutes: readingMinutes(source),
    source,
    // A fresh key per Document blocks its Images distantes again.
    body: (
      <RemoteImages key={++openedCount}>
        <MarkdownDocument
          value={parsed}
          // Figures first: the safe a/img overrides always win.
          components={figureRenderer ? { ...figureRenderer.components, ...documentComponents } : documentComponents}
        />
      </RemoteImages>
    ),
    toc: flatToc((parsed.meta as { toc?: { links: TocLink[] } }).toc?.links ?? []),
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
