import { GRAPH_ADAPTERS } from "@/registry/default/graph-comark/adapters"
import { defineComarkPlugin, type ElementNode, type Node } from "comark"
import { visit } from "comark/utils"
import { INVALID_YAML } from "./figures"

// components() turns any directive into an element of that name (`:video`, `:meta`) and the renderer
// creates it as is: only the elements below reach the page, each with only the attributes it lists.

export const UNKNOWN_FIGURE = "unknown-figure"

/** The Figures of the allowlist (ADR 0001): every tag of mdxcn's graph-comark table, with a dash or not. */
export const FIGURE_TAGS: ReadonlySet<string> = new Set(Object.keys(GRAPH_ADAPTERS))

const heading = ["id"]
const cell = ["style"]

// What markdown and the enabled plugins produce. a and img go through SafeLink and SafeImage.
const NATIVE: Record<string, readonly string[]> = {
  p: [], em: [], strong: [], del: [], span: [], hr: [], br: [],
  h1: heading, h2: heading, h3: heading, h4: heading, h5: heading, h6: heading,
  ul: ["class"], ol: ["start"], li: ["class"],
  a: ["href", "title"],
  img: ["src", "alt", "title"],
  code: ["class"],
  pre: ["language", "filename", "highlights", "meta"],
  blockquote: ["as"],
  table: [], thead: [], tbody: [], tr: [], th: cell, td: cell,
  // Task lists only: any other input is not markdown.
  input: ["class", "type", ":disabled", ":checked"],
  math: ["class", "content"],
  mermaid: ["content"],
}

// Attributes whose value is checked too: alignment of a table column, GitHub alert kind, task checkbox.
const VALUES: Record<string, RegExp> = {
  style: /^text-align:(left|center|right)$/,
  as: /^(note|tip|important|warning|caution)$/,
  type: /^checkbox$/,
}

// A Figure reads data from any key, but none of these may reach the elements it spreads its props on.
const UNSAFE_FIGURE_PROP = /^:?(on|style$|srcset$|poster$|src$|background$|http-?equiv$|formaction$|as$|is$)/i

const PRIMITIVE = new Set(["string", "number", "boolean"])

// Shown as « Figure non reconnue » with its primitive attributes as text; its children are dropped.
function unknownFigure([tag, props]: ElementNode): ElementNode {
  const shown = Object.entries(props).filter(([, value]) => PRIMITIVE.has(typeof value))
  return [UNKNOWN_FIGURE, { ...Object.fromEntries(shown), name: tag }]
}

function allow(element: ElementNode): ElementNode | undefined {
  const [tag, props] = element
  if (FIGURE_TAGS.has(tag)) {
    if (props.erreur === INVALID_YAML) return unknownFigure(element)
    element[1] = Object.fromEntries(Object.entries(props).filter(([key]) => !UNSAFE_FIGURE_PROP.test(key)))
    return undefined
  }
  const allowed = NATIVE[tag]
  if (!allowed || (tag === "input" && props.type !== "checkbox")) return unknownFigure(element)
  element[1] = Object.fromEntries(
    Object.entries(props).filter(([key, value]) => allowed.includes(key) && (VALUES[key]?.test(String(value)) ?? true)),
  )
  return undefined
}

export const allowlist = defineComarkPlugin(() => ({
  name: "allowlist",
  post(state) {
    visit(
      state.tree,
      (node) => Array.isArray(node) && typeof node[0] === "string",
      (node) => allow(node as ElementNode),
    )
  },
}))

/** True when the Figures' code must load: a Figure, or one shown as « Figure non reconnue ». */
export function hasFigure(nodes: Node[]): boolean {
  return nodes.some(
    (node) =>
      Array.isArray(node) &&
      typeof node[0] === "string" &&
      (FIGURE_TAGS.has(node[0]) || node[0] === UNKNOWN_FIGURE || hasFigure(node.slice(2) as Node[])),
  )
}
