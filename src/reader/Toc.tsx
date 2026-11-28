import { useEffect, useState, useSyncExternalStore } from "react"
import type { TocLink } from "../render/document"
import "./toc.css"

// A heading becomes the current section once its top passes this line (below the sticky bar).
const READING_LINE = 120

function useCurrentSection(links: TocLink[]) {
  const [current, setCurrent] = useState<string | null>(null)
  useEffect(() => {
    const update = () => {
      const headings = links.flatMap((link) => document.getElementById(link.id) ?? [])
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      const passed = atBottom ? headings : headings.filter((heading) => heading.getBoundingClientRect().top <= READING_LINE)
      setCurrent((passed.at(-1) ?? headings[0])?.id ?? null)
    }
    update()
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    return () => {
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [links])
  return current
}

// Same breakpoint as toc.css: beside the article above it, folded above the article below it.
const wide = window.matchMedia("(min-width: 64rem)")
const onWideChange = (onChange: () => void) => {
  wide.addEventListener("change", onChange)
  return () => wide.removeEventListener("change", onChange)
}

export function Toc({ links }: { links: TocLink[] }) {
  const current = useCurrentSection(links)
  const isWide = useSyncExternalStore(onWideChange, () => wide.matches)
  if (links.length === 0) return null
  return (
    <nav className="toc" aria-label="Sommaire">
      {/* Remounted at the breakpoint so it opens beside the article and folds again on a phone. */}
      <details key={String(isWide)} open={isWide}>
        <summary>Sommaire</summary>
        <p className="toc-title">Sur cette page</p>
        <ul>
          {links.map((link) => (
            <li key={link.id}>
              <a
                href={`#${link.id}`}
                className={link.depth > 2 ? "toc-sub" : undefined}
                aria-current={link.id === current ? "location" : undefined}
              >
                {link.text}
              </a>
            </li>
          ))}
        </ul>
      </details>
    </nav>
  )
}
