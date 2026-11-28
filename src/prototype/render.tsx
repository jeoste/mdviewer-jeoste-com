// PROTOTYPE (branch prototype/design): shared rendering pipeline for the three design variants.
// Throwaway: the real module gets rewritten with tests when the winner is folded in.
import { useEffect, useState, type ComponentProps, type ComponentType } from "react"
import { parseMarkdown, type MarkdownDocument as Doc, type NodeTransform } from "comark"
import { MarkdownDocument } from "@comark/react"
import alert from "@comark/react/plugins/alert"
import attributes from "@comark/react/plugins/attributes"
import components from "@comark/react/plugins/components"
import frontmatter from "@comark/react/plugins/frontmatter"
import linkify from "@comark/react/plugins/linkify"
import math, { Math } from "@comark/react/plugins/math"
import mermaid, { Mermaid } from "@comark/react/plugins/mermaid"
import security from "@comark/react/plugins/security"
import shiki from "@comark/react/plugins/shiki"
import taskList from "@comark/react/plugins/task-list"
import toc from "@comark/react/plugins/toc"
import "katex/dist/katex.min.css"
import { graphComponents } from "@/registry/default/graph-comark/graph-comark"

export type TocLink = { id: string; text: string; depth: number; children?: TocLink[] }

// No `html()` plugin: raw HTML and JSX in a document stay plain text (ADR 0001).
const plugins = [
  linkify(),
  frontmatter(),
  alert(),
  taskList(),
  components(),
  attributes(),
  math(),
  mermaid({ theme: "zinc-light", themeDark: "zinc-dark" }),
  shiki(),
  toc({ depth: 3, searchDepth: 3 }),
  security({ blockedTags: ["script", "style", "iframe", "object", "embed", "form"] }),
]

export const parse = (source: string) => parseMarkdown(source, { registerDefaultPlugins: false, plugins })

export function useParsed(source: string) {
  const [doc, setDoc] = useState<Doc | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    parse(source)
      .then((d) => live && setDoc(d))
      .catch((e) => live && setError(String(e)))
    return () => {
      live = false
    }
  }, [source])
  const tocLinks: TocLink[] = (doc?.meta as { toc?: { links: TocLink[] } } | undefined)?.toc?.links ?? []
  return { doc, error, toc: tocLinks }
}

function SafeLink(props: ComponentProps<"a">) {
  const external = /^https?:/i.test(props.href ?? "")
  return <a {...props} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} />
}

// Remote images are blocked until the reader opts in (Q7, Q16).
export function makeImage(allowRemote: boolean, onAsk: () => void) {
  return function Img(props: ComponentProps<"img">) {
    const remote = /^https?:/i.test(String(props.src ?? ""))
    if (remote && !allowRemote) {
      return (
        <button type="button" className="remote-image" onClick={onAsk}>
          Image distante bloquée · {props.alt || "sans titre"} · Charger les images
        </button>
      )
    }
    return <img {...props} loading="lazy" />
  }
}

const ALERT_LABELS: Record<string, string> = {
  note: "Note",
  tip: "Astuce",
  important: "Important",
  warning: "Attention",
  caution: "Prudence",
}

// GitHub alerts arrive as <blockquote as="note">.
function Quote({ as, children, __node, ...rest }: Record<string, any>) {
  void __node
  return (
    <blockquote data-kind={as} {...rest}>
      {as && ALERT_LABELS[as] && <span className="alert-label">{ALERT_LABELS[as]}</span>}
      {children}
    </blockquote>
  )
}

// Props hold React children (circular), so only show the primitive attributes.
function UnknownFigure({ __node, children, ...rest }: Record<string, unknown>) {
  void __node
  void children
  const attrs = Object.entries(rest).filter(([, v]) => ["string", "number", "boolean"].includes(typeof v))
  return (
    <div className="unknown-figure">
      <strong>Figure non reconnue</strong>
      <code>{attrs.map(([k, v]) => `${k}: ${v}`).join(" · ")}</code>
    </div>
  )
}

// A dashed tag (`::graph-foo`) that no allowed component handles becomes a visible "unknown figure".
const KNOWN = new Set([...Object.keys(graphComponents), "math", "mermaid"])
const flagUnknown: NodeTransform = ({ tag, props }) =>
  tag.includes("-") && !KNOWN.has(tag) ? { tag: "unknown-figure", props: { ...props, name: tag } } : undefined

export function Rendered({
  doc,
  className,
  allowRemote,
  onAskImages,
}: {
  doc: Doc
  className?: string
  allowRemote: boolean
  onAskImages: () => void
}) {
  const map: Record<string, ComponentType<any>> = {
    ...graphComponents,
    math: Math,
    mermaid: Mermaid,
    a: SafeLink,
    blockquote: Quote,
    "unknown-figure": UnknownFigure,
    img: makeImage(allowRemote, onAskImages),
  }
  return (
    <MarkdownDocument
      value={doc}
      components={map}
      transformNode={flagUnknown}
      className={className}
    />
  )
}
