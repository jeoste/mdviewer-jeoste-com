// Loaded only when a Document has a mermaid block: beautiful-mermaid and elk stay out of the home bundle.
import { renderMermaidSVG, THEMES } from "beautiful-mermaid"
import { useMemo } from "react"
import "./mermaid.css"

// beautiful-mermaid always @imports its font from fonts.googleapis.com: drop it and use the self-hosted Geist (ADR 0002).
const fontImport = /@import url\([^)]*\);/g

export default function Mermaid({ content }: { content: string }) {
  const svg = useMemo(() => {
    try {
      return renderMermaidSVG(content, { ...THEMES["zinc-light"], font: "Geist Variable", transparent: true }).replace(fontImport, "")
    } catch {
      return null
    }
  }, [content])
  if (svg === null) return <pre className="mermaid-error">{content}</pre>
  // The SVG escapes every label: no markup from the Document reaches the page.
  return <div className="mermaid" dangerouslySetInnerHTML={{ __html: svg }} />
}
