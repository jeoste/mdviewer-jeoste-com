import { graphComponents } from "@/registry/default/graph-comark/graph-comark"
import type { NodeTransform } from "comark"
import type { ComponentType } from "react"
import { INVALID_YAML } from "./figures"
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

// Not componentsManifest: Comark calls it for every unmapped tag (h2, p...).
export const transformNode: NodeTransform = ({ tag, props }) =>
  tag.includes("-") && (!(tag in components) || props.erreur === INVALID_YAML)
    ? { tag: "unknown-figure", props: { ...props, name: tag } }
    : undefined
