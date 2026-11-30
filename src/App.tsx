import { useEffect, useRef, useState, type ChangeEvent } from "react"
import { clearRecents, formatOpenedAt, formatSize, listRecents, rememberRecent, type Recent } from "./recents"
import { Toc } from "./reader/Toc"
import { openDocument, type OpenedDocument } from "./render/document"
import { isTypingField, PrintButton, SourceButton, SourceText, ThemeButton, usePrintShortcut, useSourceView, useTheme } from "./reader-view"

type Draft = { text: string; name: string | null }

const DOCUMENT_EXTENSIONS = ["md", "markdown", "mdx", "txt"]
const DOCUMENT_FILE = new RegExp(`\\.(${DOCUMENT_EXTENSIONS.join("|")})$`, "i")
const DOCUMENT_ACCEPT = [
  ...DOCUMENT_EXTENSIONS.map((extension) => `.${extension}`),
  "text/markdown",
  "text/plain",
].join(",")

function isDocumentFile(file: File) {
  return DOCUMENT_FILE.test(file.name)
}

function isFileDrag(event: DragEvent) {
  return Array.from(event.dataTransfer?.types ?? []).includes("Files")
}

export function App() {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [opened, setOpened] = useState<OpenedDocument | null>(null)
  const [recents, setRecents] = useState<Recent[] | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const readGeneration = useRef(0)
  const { source, toggleSource } = useSourceView(opened !== null)
  const { dark, toggleTheme } = useTheme()
  usePrintShortcut(opened !== null)

  function publish(text: string, name: string | null) {
    setDraft({ text, name })
  }

  function showPasted(text: string) {
    readGeneration.current += 1
    publish(text, null)
  }

  function openRecent(recent: Recent) {
    readGeneration.current += 1
    publish(recent.content, recent.name)
  }

  function eraseRecents() {
    void clearRecents().then((cleared) => {
      if (cleared) setRecents([])
    })
  }

  function goHome() {
    readGeneration.current += 1
    setDraft(null)
    setOpened(null)
    void listRecents().then(setRecents)
  }

  function takeFile(file: File | undefined) {
    if (!file || !isDocumentFile(file)) return
    const generation = ++readGeneration.current
    const name = file.name
    void file.text().then((text) => {
      if (generation !== readGeneration.current) return
      publish(text, name)
    })
  }

  function onPick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    takeFile(file)
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.shiftKey) return
      if (event.code !== "KeyO" || (!event.metaKey && !event.ctrlKey)) return
      inputRef.current?.click()
      event.preventDefault()
    }
    window.addEventListener("keydown", onKey, true)
    return () => window.removeEventListener("keydown", onKey, true)
  }, [])

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (isTypingField(event.target)) return
      const text = event.clipboardData?.getData("text/plain")
      if (!text) return
      event.preventDefault()
      showPasted(text)
    }
    window.addEventListener("paste", onPaste)
    return () => window.removeEventListener("paste", onPaste)
  }, [])

  useEffect(() => {
    let depth = 0
    const onDragEnter = (event: DragEvent) => {
      if (!isFileDrag(event)) return
      event.preventDefault()
      depth += 1
      setDragOver(true)
    }
    const onDragOver = (event: DragEvent) => {
      if (!isFileDrag(event)) return
      event.preventDefault()
    }
    const onDragLeave = (event: DragEvent) => {
      if (!isFileDrag(event)) return
      depth -= 1
      if (depth <= 0) {
        depth = 0
        setDragOver(false)
      }
    }
    const onDrop = (event: DragEvent) => {
      event.preventDefault()
      depth = 0
      setDragOver(false)
      takeFile(event.dataTransfer?.files[0])
    }
    window.addEventListener("dragenter", onDragEnter)
    window.addEventListener("dragover", onDragOver)
    window.addEventListener("dragleave", onDragLeave)
    window.addEventListener("drop", onDrop)
    return () => {
      window.removeEventListener("dragenter", onDragEnter)
      window.removeEventListener("dragover", onDragOver)
      window.removeEventListener("dragleave", onDragLeave)
      window.removeEventListener("drop", onDrop)
    }
  }, [])

  useEffect(() => {
    let current = true
    void listRecents().then((items) => {
      if (current) setRecents(items)
    })
    return () => {
      current = false
    }
  }, [])

  useEffect(() => {
    if (draft === null) return
    let current = true
    const { text, name } = draft
    void openDocument(text).then(async (document) => {
      if (!current) return
      const titled = name === null ? document : { ...document, title: name }
      try {
        await rememberRecent(titled.title, text)
      } catch {
        // A refused store must not block reading.
      }
      if (!current) return
      setOpened(titled)
    })
    return () => {
      current = false
    }
  }, [draft])

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={DOCUMENT_ACCEPT}
        hidden
        onChange={onPick}
      />
      {opened === null ? (
        <Home
          dragOver={dragOver}
          onOpen={() => inputRef.current?.click()}
          recents={recents ?? []}
          onOpenRecent={openRecent}
          onClear={eraseRecents}
        />
      ) : (
        <>
          <header>
            <div className="bar">
              <button type="button" className="brand" onClick={goHome} aria-label="Accueil">
                mdviewer /
              </button>
              <span className="doc-name">{opened.title}</span>
              <span className="reading-time">· {opened.minutes} min</span>
              <div className="bar-actions">
                <SourceButton source={source} onToggle={toggleSource} />
                <ThemeButton dark={dark} onToggle={toggleTheme} />
                <PrintButton />
              </div>
            </div>
          </header>
          <div className="reader">
            <article>
              <p className="print-title">{opened.heading}</p>
              {source ? <SourceText text={opened.source} /> : opened.body}
            </article>
            {!source && <Toc links={opened.toc} />}
          </div>
        </>
      )}
    </>
  )
}

function Home({
  dragOver,
  onOpen,
  recents,
  onOpenRecent,
  onClear,
}: {
  dragOver: boolean
  onOpen: () => void
  recents: Recent[]
  onOpenRecent: (recent: Recent) => void
  onClear: () => void
}) {
  return (
    <main className="home">
      <p className="eyebrow">mdviewer</p>
      <h1>Lire du markdown, joliment.</h1>
      <p className="lede">Le Document reste dans votre navigateur. Rien n{"'"}est envoyé.</p>
      <section className={dragOver ? "drop over" : "drop"} aria-label="Dépôt">
        <p className="drop-title">Déposez un fichier .md</p>
        <p className="hint">
          ou <button type="button" onClick={onOpen}>Ouvrir</button>
          {" · ou collez avec "}
          <kbd>⌘V</kbd>
        </p>
      </section>
      {recents.length > 0 && (
        <section className="recents" aria-label="Récents">
          <div className="recents-head">
            <h2>Récents</h2>
            <button type="button" onClick={onClear}>Tout effacer</button>
          </div>
          <ul>
            {recents.map((recent) => (
              <li key={recent.name}>
                <button type="button" onClick={() => onOpenRecent(recent)}>
                  <span className="recent-name">{recent.name}</span>
                  <span className="recent-size">{formatSize(recent.size)}</span>
                  <span className="recent-when">{formatOpenedAt(recent.openedAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
