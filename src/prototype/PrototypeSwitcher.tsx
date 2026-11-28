// PROTOTYPE switcher: floating bar to flip variants (?variant=) and screens (?screen=). Never shipped.
import { useEffect } from "react"

export type Screen = "home" | "doc"

const NAMES: Record<string, string> = { A: "Geist", B: "Linear", C: "Éditorial" }

function setParam(key: string, value: string) {
  const url = new URL(location.href)
  url.searchParams.set(key, value)
  history.replaceState(null, "", url)
  dispatchEvent(new PopStateEvent("popstate"))
}

export function PrototypeSwitcher({ variants, current, screen }: { variants: string[]; current: string; screen: Screen }) {
  const i = variants.indexOf(current)
  const go = (d: number) => setParam("variant", variants[(i + d + variants.length) % variants.length])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest("input, textarea, [contenteditable]")) return
      if (e.key === "ArrowLeft") go(-1)
      if (e.key === "ArrowRight") go(1)
    }
    addEventListener("keydown", onKey)
    return () => removeEventListener("keydown", onKey)
  })

  if (import.meta.env.PROD) return null
  return (
    <div
      style={{ fontFamily: "ui-monospace, monospace" }}
      className="print:hidden fixed bottom-4 left-1/2 z-[100] -translate-x-1/2 flex items-center gap-1 rounded-full bg-fuchsia-600 px-2 py-1.5 text-xs text-white shadow-2xl ring-2 ring-white"
    >
      <button className="rounded-full px-2 py-1 hover:bg-white/20" onClick={() => go(-1)}>←</button>
      <span className="px-2">
        {current} ({NAMES[current]})
      </span>
      <button className="rounded-full px-2 py-1 hover:bg-white/20" onClick={() => go(1)}>→</button>
      <span className="mx-1 h-4 w-px bg-white/40" />
      {(["home", "doc"] as const).map((s) => (
        <button
          key={s}
          onClick={() => setParam("screen", s)}
          className={`rounded-full px-2 py-1 ${s === screen ? "bg-white text-fuchsia-700" : "hover:bg-white/20"}`}
        >
          {s === "home" ? "Accueil" : "Document"}
        </button>
      ))}
    </div>
  )
}
