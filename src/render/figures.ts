import { defineComarkPlugin, type MarkdownItPlugin, type Node } from "comark"

type BlockRule = (state: { env: { comarkBlockTokens: { attrSet(name: string, value: string): void }[] } }, start: number, end: number, silent: boolean) => boolean
type BlockRuler = { __rules__: { name: string; fn: BlockRule }[]; at(name: string, fn: BlockRule): void }

export const INVALID_YAML = "YAML invalide"

// Comark throws on a Figure whose YAML does not parse, which loses the whole Document.
// Keep the Figure instead, flagged so it renders as "Figure non reconnue".
const keepInvalidYaml: MarkdownItPlugin = (md) => {
  const ruler = (md as unknown as { block: { ruler: BlockRuler } }).block.ruler
  const original = ruler.__rules__.find((rule) => rule.name === "comark_block_yaml")?.fn
  if (!original) throw new Error("comark_block_yaml rule not found: components() must run first")
  ruler.at("comark_block_yaml", (state, start, end, silent) => {
    try {
      return original(state, start, end, silent)
    } catch {
      state.env.comarkBlockTokens[0].attrSet("erreur", INVALID_YAML)
      // Silent mode only skips the YAML lines, it does not parse them.
      return original(state, start, end, true)
    }
  })
}

export const figures = defineComarkPlugin(() => ({ name: "figures", markdownItPlugins: [keepInvalidYaml] }))

/** A Figure is any tag with a dash (`::graph-stat`), known or not. */
export function hasFigure(nodes: Node[]): boolean {
  return nodes.some(
    (node) => typeof node !== "string" && ((typeof node[0] === "string" && node[0].includes("-")) || hasFigure(node.slice(2) as Node[])),
  )
}

// Heavy: mdxcn, motion and Tailwind, loaded only for a Document that has a Figure.
export const loadFigures = () => import("./figure-components")
