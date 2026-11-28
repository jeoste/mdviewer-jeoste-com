import { defineComarkPlugin, type MarkdownItPlugin } from "comark"

type BlockRule = (state: { env: { comarkBlockTokens?: { attrSet(name: string, value: string): void }[] } }, start: number, end: number, silent: boolean) => boolean
type BlockRuler = { __rules__: { name: string; fn: BlockRule }[]; at(name: string, fn: BlockRule): void }

export const INVALID_YAML = "YAML invalide"

// Comark throws on a Figure whose YAML does not parse, which loses the whole Document.
// Keep the Figure instead, flagged so it renders as "Figure non reconnue".
const keepInvalidYaml: MarkdownItPlugin = (md) => {
  const ruler = (md as unknown as { block?: { ruler?: BlockRuler } }).block?.ruler
  const original = ruler?.__rules__?.find((rule) => rule.name === "comark_block_yaml")?.fn
  // Private Comark internals: if they move, lose this guard rather than every Document.
  if (!ruler || !original) return
  ruler.at("comark_block_yaml", (state, start, end, silent) => {
    try {
      return original(state, start, end, silent)
    } catch {
      state.env.comarkBlockTokens?.[0]?.attrSet("erreur", INVALID_YAML)
      // Silent mode only skips the YAML lines, it does not parse them.
      return original(state, start, end, true)
    }
  })
}

export const figures = defineComarkPlugin(() => ({ name: "figures", markdownItPlugins: [keepInvalidYaml] }))

// Heavy: mdxcn, motion and Tailwind, loaded only for a Document that has a Figure.
export const loadFigures = () => import("./figure-components")
