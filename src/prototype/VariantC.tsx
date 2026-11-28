// PROTOTYPE · Variant C "Éditorial": warm paper, serif, no persistent chrome, hero title, margin TOC, toolbar on scroll.
import { useEffect, useState } from "react"
import { Code2, Printer } from "lucide-react"
import { flatToc, readingMinutes, useActiveHeading, useDropzone, type VariantProps } from "./shared"

export const name = "Éditorial"

const paper = "bg-[oklch(0.975_0.012_80)] text-[oklch(0.27_0.02_60)]"

export function VariantC(p: VariantProps) {
  return <div className={`min-h-dvh ${paper} [font-family:'Newsreader_Variable',Georgia,serif]`}>{p.screen === "home" ? <Home {...p} /> : <Reader {...p} />}</div>
}

function Home(p: VariantProps) {
  const { over, zone, picker, open } = useDropzone(p.onFile)
  return (
    <main {...zone} className="mx-auto grid min-h-dvh max-w-6xl grid-cols-1 items-center gap-16 px-8 py-20 lg:grid-cols-[1.2fr_1fr]">
      <div>
        <p className="text-sm italic text-[oklch(0.5_0.13_35)]">mdviewer</p>
        <h1 className="mt-4 text-6xl font-[450] leading-[1.02] tracking-[-0.025em] md:text-7xl">
          Vos documents,
          <br />
          <em className="text-[oklch(0.5_0.13_35)]">mis en page.</em>
          <br />
          Et nulle part ailleurs.
        </h1>
        <p className="mt-8 max-w-md text-xl leading-relaxed text-[oklch(0.42_0.03_55)]">
          Déposez un fichier markdown n'importe où sur cette page. Il est lu par votre navigateur et n'en sort jamais.
        </p>
        <div className="mt-10 flex items-center gap-6 [font-family:'Inter_Variable',sans-serif] text-sm">
          <button onClick={open} className="rounded-full bg-[oklch(0.27_0.02_60)] px-6 py-3 text-[oklch(0.975_0.012_80)] transition-transform hover:-translate-y-0.5">
            Ouvrir un fichier
          </button>
          <span className="text-[oklch(0.5_0.03_55)]">ou collez-le, ⌘V</span>
        </div>
        {picker}
      </div>

      <div className="relative">
        <div className={`absolute inset-0 translate-x-3 translate-y-3 rotate-2 rounded-sm bg-[oklch(0.94_0.02_75)] transition-transform duration-500 ${over ? "rotate-6" : ""}`} />
        <div className={`relative rounded-sm bg-white p-8 shadow-[0_30px_60px_-30px_oklch(0.3_0.05_50/0.35)] transition-transform duration-500 ${over ? "-rotate-2 scale-[1.03]" : ""}`}>
          <p className="text-xs uppercase tracking-[0.25em] text-[oklch(0.5_0.03_55)] [font-family:'Inter_Variable',sans-serif]">Récemment lus</p>
          <ol className="mt-6 space-y-5">
            {p.recents.map((r, i) => (
              <li key={r.name}>
                <button onClick={p.onOpenRecent} className="group flex w-full items-baseline gap-4 text-left">
                  <span className="text-sm tabular-nums text-[oklch(0.6_0.08_40)]">{String(i + 1).padStart(2, "0")}</span>
                  <span className="flex-1 text-xl leading-snug group-hover:italic">{r.name.replace(/\.mdx?$/, "")}</span>
                  <span className="border-b border-dotted border-[oklch(0.8_0.02_70)] flex-[0_1_3rem]" />
                  <span className="text-sm italic text-[oklch(0.5_0.03_55)]">{r.when}</span>
                </button>
              </li>
            ))}
          </ol>
          <button className="mt-8 text-xs text-[oklch(0.55_0.03_55)] underline-offset-4 hover:underline [font-family:'Inter_Variable',sans-serif]">Tout effacer</button>
        </div>
      </div>
    </main>
  )
}

function Reader(p: VariantProps) {
  const [source, setSource] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const links = flatToc(p.toc).filter((l) => l.depth === 2)
  const active = useActiveHeading(links.map((l) => l.id))
  const title = (p.source.match(/^#\s+(.+)$/m)?.[1] ?? p.name).trim()
  const lead = p.source.split("\n\n").find((b) => b && !b.startsWith("#"))?.replace(/\*\*/g, "")

  useEffect(() => {
    const on = () => setScrolled(scrollY > 320)
    addEventListener("scroll", on, { passive: true })
    return () => removeEventListener("scroll", on)
  }, [])

  return (
    <>
      <div
        className={`fixed inset-x-0 top-4 z-40 mx-auto flex w-fit items-center gap-4 rounded-full bg-white/80 px-5 py-2 text-sm shadow-[0_10px_30px_-12px_oklch(0.3_0.05_50/0.3)] ring-1 ring-black/5 backdrop-blur-md transition-all duration-500 [font-family:'Inter_Variable',sans-serif] print:hidden ${
          scrolled ? "translate-y-0 opacity-100" : "-translate-y-16 opacity-0"
        }`}
      >
        <span className="max-w-64 truncate italic [font-family:'Newsreader_Variable',serif]">{title}</span>
        <button onClick={() => setSource(!source)} className="inline-flex items-center gap-1.5 text-[oklch(0.45_0.03_55)] hover:text-black"><Code2 className="size-3.5" /> Source</button>
        <button onClick={() => print()} className="inline-flex items-center gap-1.5 text-[oklch(0.5_0.13_35)]"><Printer className="size-3.5" /> PDF</button>
      </div>

      <header className="mx-auto max-w-5xl px-8 pb-14 pt-24 md:pt-32 animate-in fade-in slide-in-from-bottom-3 duration-700">
        <p className="text-sm uppercase tracking-[0.25em] text-[oklch(0.5_0.13_35)] [font-family:'Inter_Variable',sans-serif]">
          {p.name} · {readingMinutes(p.source)} min de lecture · {links.length} parties
        </p>
        <h1 className="mt-6 max-w-4xl text-5xl font-[450] leading-[1.05] tracking-[-0.025em] md:text-7xl">{title}</h1>
        {lead && <p className="mt-8 max-w-2xl text-2xl leading-relaxed text-[oklch(0.42_0.03_55)]">{lead}</p>}
        <div className="mt-12 h-px bg-[oklch(0.85_0.02_70)]" />
      </header>

      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-12 px-8 pb-40 lg:grid-cols-[180px_minmax(0,1fr)]">
        <aside className="hidden lg:block print:hidden">
          <nav className="sticky top-24 space-y-3 text-[15px]">
            {links.map((l, i) => (
              <a key={l.id} href={`#${l.id}`} className={`flex gap-3 leading-snug transition-colors ${active === l.id ? "text-[oklch(0.27_0.02_60)]" : "text-[oklch(0.62_0.02_60)] hover:text-[oklch(0.4_0.02_60)]"}`}>
                <span className="text-xs tabular-nums text-[oklch(0.6_0.08_40)] pt-0.5">{String(i + 1).padStart(2, "0")}</span>
                <span className={active === l.id ? "italic" : ""}>{l.text}</span>
              </a>
            ))}
          </nav>
        </aside>
        <article className="max-w-[66ch]">
          {source ? <pre className="whitespace-pre-wrap font-mono text-[13px] leading-relaxed">{p.source}</pre> : p.body("vc-prose")}
        </article>
      </div>
    </>
  )
}
