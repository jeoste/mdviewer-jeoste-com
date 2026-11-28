// PROTOTYPE: props every variant receives, plus two tiny shared hooks.
import { useEffect, useRef, useState, type ReactNode } from "react"
import type { MarkdownDocument } from "comark"
import type { TocLink } from "./render"
import type { Screen } from "./PrototypeSwitcher"

export type Recent = { name: string; when: string; size: string }

export type VariantProps = {
  screen: Screen
  name: string
  doc: MarkdownDocument | null
  source: string
  toc: TocLink[]
  recents: Recent[]
  onFile: (f: File) => void
  onOpenRecent: () => void
  body: (className: string) => ReactNode
}

export function flatToc(links: TocLink[]): TocLink[] {
  return links.flatMap((l) => [l, ...flatToc(l.children ?? [])])
}

export function useActiveHeading(ids: string[]) {
  const [active, setActive] = useState<string | null>(null)
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (hit) setActive(hit.target.id)
      },
      { rootMargin: "0px 0px -70% 0px" },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [ids.join("|")])
  return active
}

export function useDropzone(onFile: (f: File) => void) {
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const zone = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault()
      setOver(true)
    },
    onDragLeave: () => setOver(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault()
      setOver(false)
      const f = e.dataTransfer.files[0]
      if (f) onFile(f)
    },
  }
  const picker = (
    <input
      ref={input}
      type="file"
      accept=".md,.markdown,.mdx,.txt,text/markdown,text/plain"
      hidden
      onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
    />
  )
  return { over, zone, picker, open: () => input.current?.click() }
}

export function readingMinutes(source: string) {
  return Math.max(1, Math.round(source.split(/\s+/).length / 230))
}
