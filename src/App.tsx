// PROTOTYPE entry (branch prototype/design): three design variants of the reader, ?variant=A|B|C & ?screen=home|doc.
import { useEffect, useState, useSyncExternalStore } from "react"
import demo from "./prototype/demo.md?raw"
import { Rendered, useParsed } from "./prototype/render"
import { PrototypeSwitcher, type Screen } from "./prototype/PrototypeSwitcher"
import type { Recent, VariantProps } from "./prototype/shared"
import { VariantA } from "./prototype/VariantA"
import { VariantB } from "./prototype/VariantB"
import { VariantC } from "./prototype/VariantC"
import "./prototype/variants.css"

const VARIANTS = { A: VariantA, B: VariantB, C: VariantC }
const RECENTS: Recent[] = [
  { name: "migration-api-commandes.md", when: "à l'instant", size: "3,1 Ko" },
  { name: "notes-atelier-mdm.md", when: "hier", size: "12 Ko" },
  { name: "README.md", when: "lun. 24", size: "6,4 Ko" },
  { name: "cadrage-flux-parapheur.md", when: "18 nov.", size: "21 Ko" },
]

const subscribe = (cb: () => void) => (addEventListener("popstate", cb), () => removeEventListener("popstate", cb))
const useSearch = () => useSyncExternalStore(subscribe, () => location.search)

export default function App() {
  const params = new URLSearchParams(useSearch())
  const variant = (params.get("variant") ?? "A") as keyof typeof VARIANTS
  const screen = (params.get("screen") ?? "doc") as Screen
  const [source, setSource] = useState(demo)
  const [name, setName] = useState("migration-api-commandes.md")
  const [allowRemote, setAllowRemote] = useState(false)
  const { doc, toc } = useParsed(source)

  const show = (text: string, n: string) => {
    setSource(text)
    setName(n)
    const url = new URL(location.href)
    url.searchParams.set("screen", "doc")
    history.replaceState(null, "", url)
    dispatchEvent(new PopStateEvent("popstate"))
    scrollTo(0, 0)
  }

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea")) return
      const text = e.clipboardData?.getData("text/plain")
      if (text?.trim()) show(text, text.match(/^#\s+(.+)$/m)?.[1] ?? "Sans titre")
    }
    addEventListener("paste", onPaste)
    return () => removeEventListener("paste", onPaste)
  }, [])

  const Variant = VARIANTS[variant] ?? VariantA
  const props: VariantProps = {
    screen,
    name,
    doc,
    source,
    toc,
    recents: RECENTS,
    onFile: (f) => f.text().then((t) => show(t, f.name)),
    onOpenRecent: () => show(demo, "migration-api-commandes.md"),
    body: (className) =>
      doc ? <Rendered doc={doc} className={className} allowRemote={allowRemote} onAskImages={() => setAllowRemote(true)} /> : <p className="opacity-50">Rendu…</p>,
  }

  return (
    <>
      <Variant key={variant} {...props} />
      <PrototypeSwitcher variants={Object.keys(VARIANTS)} current={variant} screen={screen} />
    </>
  )
}
