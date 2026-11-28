import { useEffect, useState } from "react"
import { openDocument, type OpenedDocument } from "./render/document"

function isTypingField(target: EventTarget | null) {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLElement && target.isContentEditable)
  )
}

export function App() {
  const [pasted, setPasted] = useState<string | null>(null)
  const [opened, setOpened] = useState<OpenedDocument | null>(null)

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (isTypingField(event.target)) return
      const text = event.clipboardData?.getData("text/plain")
      if (!text) return
      event.preventDefault()
      setPasted(text)
    }
    window.addEventListener("paste", onPaste)
    return () => window.removeEventListener("paste", onPaste)
  }, [])

  useEffect(() => {
    if (pasted === null) return
    let current = true
    void openDocument(pasted).then((document) => {
      if (current) setOpened(document)
    })
    return () => {
      current = false
    }
  }, [pasted])

  if (opened === null) return <Home />

  return (
    <>
      <header>
        <div className="bar">
          <span className="brand">mdviewer /</span>
          <span className="doc-name">{opened.title}</span>
          <span className="reading-time">· {opened.minutes} min</span>
        </div>
      </header>
      <article>{opened.body}</article>
    </>
  )
}

function Home() {
  return (
    <main className="home">
      <p className="eyebrow">mdviewer</p>
      <h1>Lire du markdown, joliment.</h1>
      <p className="lede">Le Document reste dans votre navigateur. Rien n{"'"}est envoyé.</p>
      <p className="hint">
        Collez un texte avec <kbd>⌘V</kbd>.
      </p>
    </main>
  )
}
