import { graphComponents } from "@/registry/default/graph-comark/graph-comark"
import type { ComponentType } from "react"
import "./figures.css"

// Children are React elements (circular): show only the primitive attributes.
function UnknownFigure({ children, ...props }: Record<string, unknown>) {
  void children
  const attributes = Object.entries(props).filter(([key, value]) => key !== "__node" && ["string", "number", "boolean"].includes(typeof value))
  return (
    <div className="unknown-figure">
      <strong>Figure non reconnue</strong>
      <code>{attributes.map(([key, value]) => `${key}: ${value}`).join(" · ")}</code>
    </div>
  )
}

export const components: Record<string, ComponentType<Record<string, unknown>>> = {
  ...graphComponents,
  "unknown-figure": UnknownFigure,
}
