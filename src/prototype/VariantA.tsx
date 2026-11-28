// PROTOTYPE · Variant A "Geist": crisp black/white, top bar + reading column + right TOC.
import { useState } from "react"
import { ArrowUpRight, Code2, FileText, Moon, Printer, Sun, Upload } from "lucide-react"
import { flatToc, readingMinutes, useActiveHeading, useDropzone, type VariantProps } from "./shared"

export const name = "Geist"

export function VariantA(p: VariantProps) {
  const [dark, setDark] = useState(false)
  return (
    <div className={dark ? "dark" : ""}>
      <div className="min-h-dvh bg-background text-foreground transition-colors duration-300">
        {p.screen === "home" ? <Home {...p} /> : <Reader {...p} dark={dark} setDark={setDark} />}
      </div>
    </div>
  )
}

function Home(p: VariantProps) {
  const { over, zone, picker, open } = useDropzone(p.onFile)
  return (
    <main className="relative mx-auto flex min-h-dvh max-w-3xl flex-col justify-center px-6 py-24">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-0 [background-image:linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)] opacity-60"
      />
      <div className="relative">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">mdviewer</p>
        <h1 className="mt-3 text-5xl font-semibold tracking-[-0.045em]">Lire du markdown, joliment.</h1>
        <p className="mt-4 max-w-md text-muted-foreground">Le document reste dans votre navigateur. Rien n'est envoyé, rien n'est stocké ailleurs.</p>

        <button
          {...zone}
          onClick={open}
          className={`group mt-10 flex w-full flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-14 transition-all duration-300 ${
            over ? "scale-[1.01] border-foreground bg-muted" : "border-border bg-background/60 hover:border-foreground/40"
          }`}
        >
          <span className="grid size-11 place-items-center rounded-full border bg-background shadow-sm transition-transform duration-300 group-hover:-translate-y-0.5">
            <Upload className="size-4" />
          </span>
          <span className="font-medium">Déposez un fichier .md</span>
          <span className="text-sm text-muted-foreground">
            ou <span className="underline underline-offset-4">parcourez</span> · ou collez avec <kbd className="rounded border px-1 font-mono text-xs">⌘V</kbd>
          </span>
        </button>
        {picker}

        <div className="mt-12">
          <div className="mb-3 flex items-center justify-between text-xs uppercase tracking-[0.15em] text-muted-foreground">
            <span>Récents</span>
            <button className="normal-case tracking-normal hover:text-foreground">Tout effacer</button>
          </div>
          <ul className="divide-y rounded-xl border bg-background">
            {p.recents.map((r) => (
              <li key={r.name}>
                <button onClick={p.onOpenRecent} className="group flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition-colors hover:bg-muted/60">
                  <FileText className="size-4 text-muted-foreground" />
                  <span className="flex-1 truncate font-medium">{r.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">{r.size}</span>
                  <span className="w-20 text-right text-xs text-muted-foreground">{r.when}</span>
                  <ArrowUpRight className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  )
}

function Reader(p: VariantProps & { dark: boolean; setDark: (d: boolean) => void }) {
  const [source, setSource] = useState(false)
  const links = flatToc(p.toc)
  const active = useActiveHeading(links.map((l) => l.id))
  return (
    <>
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex h-12 max-w-6xl items-center gap-3 px-5 text-sm">
          <span className="font-mono text-xs text-muted-foreground">mdviewer /</span>
          <span className="truncate font-medium">{p.name}</span>
          <span className="text-xs text-muted-foreground">· {readingMinutes(p.source)} min</span>
          <div className="ml-auto flex items-center gap-1">
            <IconBtn label="Source (S)" active={source} onClick={() => setSource(!source)}><Code2 className="size-4" /></IconBtn>
            <IconBtn label="Thème" onClick={() => p.setDark(!p.dark)}>{p.dark ? <Sun className="size-4" /> : <Moon className="size-4" />}</IconBtn>
            <button onClick={() => print()} className="ml-1 inline-flex h-8 items-center gap-2 rounded-lg bg-foreground px-3 text-xs font-medium text-background transition-opacity hover:opacity-85">
              <Printer className="size-3.5" /> Exporter en PDF
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-16 px-5 py-14 lg:grid-cols-[minmax(0,1fr)_200px]">
        <article className="mx-auto w-full max-w-[70ch] animate-in fade-in slide-in-from-bottom-2 duration-500">
          {source ? <pre className="whitespace-pre-wrap rounded-xl border bg-muted/50 p-5 font-mono text-[13px] leading-relaxed">{p.source}</pre> : p.body("va-prose")}
        </article>
        <aside className="hidden lg:block print:hidden">
          <nav className="sticky top-24 text-[13px]">
            <p className="mb-3 font-medium">Sur cette page</p>
            <ul className="space-y-0.5 border-l">
              {links.map((l) => (
                <li key={l.id}>
                  <a
                    href={`#${l.id}`}
                    className={`-ml-px block border-l py-1 transition-colors ${l.depth > 2 ? "pl-6" : "pl-3"} ${
                      active === l.id ? "border-foreground font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {l.text}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>
      </div>
    </>
  )
}

function IconBtn({ children, label, onClick, active }: { children: React.ReactNode; label: string; onClick: () => void; active?: boolean }) {
  return (
    <button title={label} aria-label={label} onClick={onClick} className={`grid size-8 place-items-center rounded-lg transition-colors hover:bg-muted ${active ? "bg-muted" : ""}`}>
      {children}
    </button>
  )
}
