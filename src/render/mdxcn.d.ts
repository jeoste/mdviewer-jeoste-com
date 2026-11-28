// The vendored mdxcn sources (src/registry) are kept out of strict typing: tsc sees only this.
declare module "@/registry/default/graph-comark/graph-comark" {
  import type { ComponentType } from "react"
  export const graphComponents: Record<string, ComponentType<Record<string, unknown>>>
}

// Light: the tag table alone, so the home can know a Figure without loading the Figures.
declare module "@/registry/default/graph-comark/adapters" {
  export const GRAPH_ADAPTERS: Record<string, unknown>
}
