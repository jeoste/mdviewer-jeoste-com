import { useEffect, useLayoutEffect, useState } from "react"
import "./theme.css"

export function isTypingField(target: EventTarget | null) {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLElement && target.isContentEditable)
  )
}

// Source view of the opened Document, toggled by the Source button or the S key.
export function useSourceView(reading: boolean) {
  const [source, setSource] = useState(false)
  useEffect(() => {
    if (!reading) return
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "KeyS" || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
      if (isTypingField(event.target)) return
      setSource((shown) => !shown)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [reading])
  return { source, toggleSource: () => setSource((shown) => !shown) }
}

const systemDark = window.matchMedia("(prefers-color-scheme: dark)")

// The theme follows the system until the reader toggles it. The `dark` class on <html> is the one
// switch the CSS reads (tokens, Shiki, Mermaid, Figures); `light` overrides theme.css's media query.
export function useTheme() {
  const [system, setSystem] = useState(systemDark.matches)
  const [chosen, setChosen] = useState<boolean | null>(null)
  const dark = chosen ?? system
  useEffect(() => {
    const onChange = (event: MediaQueryListEvent) => setSystem(event.matches)
    systemDark.addEventListener("change", onChange)
    return () => systemDark.removeEventListener("change", onChange)
  }, [])
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", dark)
    document.documentElement.classList.toggle("light", !dark)
  }, [dark])
  return { dark, toggleTheme: () => setChosen(!dark) }
}

export function SourceButton({ source, onToggle }: { source: boolean; onToggle: () => void }) {
  return (
    <button type="button" className="bar-button" aria-pressed={source} title="Source (S)" onClick={onToggle}>
      Source
    </button>
  )
}

// ⌘P / Ctrl+P prints the open Document. The browser shortcut does not fire window.print in this app.
export function usePrintShortcut(reading: boolean) {
  useEffect(() => {
    if (!reading) return
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.shiftKey) return
      if (event.code !== "KeyP" || (!event.metaKey && !event.ctrlKey)) return
      event.preventDefault()
      window.print()
    }
    window.addEventListener("keydown", onKey, true)
    return () => window.removeEventListener("keydown", onKey, true)
  }, [reading])
}

export function PrintButton() {
  return (
    <button type="button" className="bar-button" title="Exporter en PDF (⌘P)" onClick={() => window.print()}>
      Exporter en PDF
    </button>
  )
}

export function ThemeButton({ dark, onToggle }: { dark: boolean; onToggle: () => void }) {
  const label = dark ? "Passer en thème clair" : "Passer en thème sombre"
  return (
    <button type="button" className="bar-button bar-icon" aria-label={label} title={label} onClick={onToggle}>
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        ) : (
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        )}
      </svg>
    </button>
  )
}

export function SourceText({ text }: { text: string }) {
  return <pre className="source-text">{text}</pre>
}
