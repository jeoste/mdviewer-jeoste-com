import type { MarkdownDocument, Node } from "comark"

function codeLanguages(nodes: Node[], found = new Set<string>()): Set<string> {
  for (const node of nodes) {
    if (typeof node === "string" || node[0] === null) continue
    const language = (node[1] as { language?: unknown }).language
    if (node[0] === "pre" && typeof language === "string") found.add(language.toLowerCase())
    codeLanguages(node.slice(2) as Node[], found)
  }
  return found
}

// Shiki and each grammar are fetched only when a code block names a language, so the home stays light.
export async function highlightCode(document: MarkdownDocument): Promise<MarkdownDocument> {
  const languages = codeLanguages(document.nodes)
  if (languages.size === 0) return document
  const { highlight } = await import("./shiki")
  return highlight(document, [...languages])
}
