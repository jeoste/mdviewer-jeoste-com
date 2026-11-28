import type { MarkdownDocument } from "comark"
import { highlightCodeBlocks } from "comark/plugins/shiki/core"
import { bundledLanguages } from "shiki/langs"
import { bundledThemes } from "shiki/themes"

// Same themes as the prototype; the dark colours ride along in --shiki-dark.
const themes = Promise.all([
  bundledThemes["material-theme-lighter"]().then((theme) => theme.default),
  bundledThemes["material-theme-palenight"]().then((theme) => theme.default),
])

export async function highlight(document: MarkdownDocument, names: string[]): Promise<MarkdownDocument> {
  const known = names.filter((name): name is keyof typeof bundledLanguages => name in bundledLanguages)
  const [languages, [light, dark]] = await Promise.all([
    Promise.all(known.map((name) => bundledLanguages[name]().then((language) => language.default))),
    themes,
  ])
  return highlightCodeBlocks(document, { languages, themes: { light, dark } })
}
