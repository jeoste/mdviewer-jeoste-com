// PROTOTYPE · Variant B "Linear": dark-first app shell, left sidebar (recents + TOC), command-palette home.
import { useState } from "react"
import { Clock, Code2, FileText, Printer, Search, Sparkles, Upload } from "lucide-react"
import { flatToc, readingMinutes, useActiveHeading, useDropzone, type VariantProps } from "./shared"

export const name = "Linear"

export function VariantB(p: VariantProps) {
  return (
    <div className="dark">
      <div className="min-h-dvh bg-[oklch(0.13_0.008_270)] text-[oklch(0.9_0.01_270)] [font-family:'Inter_Variable',sans-serif]">
        {p.screen === "home" ? <Home {...p} /> : <Reader {...p} />}
      </div>
    </div>
  )
}

function Glow() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,oklch(0.55_0.2_285/0.35),transparent)] blur-2xl" />
      <div className="absolute -bottom-60 right-0 h-[420px] w-[620px] rounded-full bg-[radial-gradient(closest-side,oklch(0.6_0.15_220/0.18),transparent)] blur-2xl" />
    </div>
  )
}

function Home(p: VariantProps) {
  const { over, zone, picker, open } = useDropzone(p.onFile)
  return (
    <main className="relative grid min-h-dvh place-items-center px-6">
      <Glow />
      <div className="relative w-full max-w-xl">
        <div className="mb-6 flex items-center justify-center gap-2 text-sm text-white/60">
          <Sparkles className="size-4 text-[oklch(0.75_0.15_285)]" /> mdviewer · tout reste dans votre navigateur
        </div>
        <div
          {...zone}
          className={`overflow-hidden rounded-2xl bg-white/[0.04] shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_30px_80px_-20px_rgb(0_0_0/0.8)] backdrop-blur-xl transition-all duration-300 ${
            over ? "shadow-[0_0_0_1px_oklch(0.7_0.18_285),0_0_60px_-10px_oklch(0.6_0.2_285/0.6)]" : ""
          }`}
        >
          <button onClick={open} className="flex w-full items-center gap-3 border-b border-white/[0.06] px-5 py-4 text-left">
            <Search className="size-4 text-white/40" />
            <span className="flex-1 text-white/50">{over ? "Relâchez pour ouvrir…" : "Déposez un fichier, collez du texte, ou ouvrez…"}</span>
            <kbd className="rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-white/50">⌘O</kbd>
          </button>
          {picker}
          <div className="p-2">
            <p className="px-3 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wider text-white/35">Récents</p>
            {p.recents.map((r, i) => (
              <button
                key={r.name}
                onClick={p.onOpenRecent}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-white/[0.06] ${i === 0 ? "bg-white/[0.05]" : ""}`}
              >
                <FileText className="size-4 text-[oklch(0.75_0.12_285)]" />
                <span className="flex-1 truncate text-white/85">{r.name}</span>
                <span className="text-xs text-white/35">{r.when}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-4 border-t border-white/[0.06] px-5 py-2.5 text-[11px] text-white/35">
            <span><kbd className="font-mono">↵</kbd> ouvrir</span>
            <span><kbd className="font-mono">⌘V</kbd> coller</span>
            <button onClick={open} className="ml-auto inline-flex items-center gap-1.5 text-white/60 hover:text-white">
              <Upload className="size-3" /> Parcourir
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}

function Reader(p: VariantProps) {
  const [source, setSource] = useState(false)
  const links = flatToc(p.toc)
  const active = useActiveHeading(links.map((l) => l.id))
  return (
    <div className="relative flex">
      <Glow />
      <aside className="sticky top-0 z-10 hidden h-dvh w-64 shrink-0 flex-col border-r border-white/[0.06] bg-black/20 px-3 py-4 backdrop-blur-xl md:flex print:hidden">
        <div className="flex items-center gap-2 px-2 text-sm font-medium text-white">
          <span className="grid size-6 place-items-center rounded-md bg-gradient-to-br from-[oklch(0.65_0.2_285)] to-[oklch(0.6_0.17_230)] text-[11px] font-bold">md</span>
          mdviewer
        </div>
        <p className="mt-6 px-2 text-[11px] font-medium uppercase tracking-wider text-white/35">Récents</p>
        <ul className="mt-1 space-y-px text-[13px]">
          {p.recents.map((r, i) => (
            <li key={r.name}>
              <button onClick={p.onOpenRecent} className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left ${i === 0 ? "bg-white/[0.07] text-white" : "text-white/55 hover:bg-white/[0.04] hover:text-white/85"}`}>
                <FileText className="size-3.5 shrink-0" />
                <span className="truncate">{i === 0 ? p.name : r.name}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-6 px-2 text-[11px] font-medium uppercase tracking-wider text-white/35">Sommaire</p>
        <nav className="mt-1 overflow-y-auto text-[13px]">
          {links.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              className={`relative block rounded-md py-1.5 pr-2 transition-colors ${l.depth > 2 ? "pl-6" : "pl-2"} ${
                active === l.id ? "text-white" : "text-white/45 hover:text-white/80"
              }`}
            >
              {active === l.id && <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-[oklch(0.72_0.17_285)] shadow-[0_0_10px_oklch(0.72_0.17_285)]" />}
              {l.text}
            </a>
          ))}
        </nav>
      </aside>
      <div className="relative min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-12 items-center gap-3 border-b border-white/[0.06] bg-[oklch(0.13_0.008_270/0.7)] px-6 text-sm backdrop-blur-xl print:hidden">
          <span className="truncate text-white/85">{p.name}</span>
          <span className="inline-flex items-center gap-1 text-xs text-white/35"><Clock className="size-3" /> {readingMinutes(p.source)} min</span>
          <div className="ml-auto flex items-center gap-1.5">
            <button onClick={() => setSource(!source)} className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs transition-colors ${source ? "bg-white/10 text-white" : "text-white/55 hover:bg-white/[0.06] hover:text-white"}`}>
              <Code2 className="size-3.5" /> Source <kbd className="font-mono text-[10px] text-white/35">S</kbd>
            </button>
            <button onClick={() => print()} className="inline-flex h-7 items-center gap-1.5 rounded-md bg-white px-2.5 text-xs font-medium text-black shadow-[0_0_20px_-4px_rgb(255_255_255/0.5)] transition-transform hover:scale-[1.03]">
              <Printer className="size-3.5" /> PDF
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-[760px] px-6 py-12 md:px-10">
          <div className="animate-in fade-in zoom-in-[0.98] duration-500">
            {source ? <pre className="whitespace-pre-wrap rounded-xl bg-white/[0.03] p-6 font-mono text-[13px] leading-relaxed text-white/75 ring-1 ring-white/[0.07]">{p.source}</pre> : p.body("vb-prose")}
          </div>
        </main>
      </div>
    </div>
  )
}
