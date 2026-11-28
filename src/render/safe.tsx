import { createContext, useContext, useState, type ComponentProps, type ReactNode } from "react"

const LINK_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"])

function resolve(address: string | undefined) {
  try {
    return new URL(address ?? "", window.location.href)
  } catch {
    return null
  }
}

// Only known protocols become links: `javascript:` and friends stay plain text.
function SafeLink({ href, children, ...rest }: ComponentProps<"a">) {
  const url = resolve(href)
  if (!url || !LINK_PROTOCOLS.has(url.protocol)) return <span {...rest}>{children}</span>
  // mailto: and tel: hand over to another app: no tab to open.
  const external = url.protocol.startsWith("http") && url.origin !== window.location.origin
  return (
    <a {...rest} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {children}
    </a>
  )
}

const RemoteImagesAllowed = createContext<{ allowed: boolean; allow: () => void }>({
  allowed: false,
  allow: () => {},
})

// Holds the reader's « Charger les images » choice for one Document.
export function RemoteImages({ children }: { children: ReactNode }) {
  const [allowed, setAllowed] = useState(false)
  return (
    <RemoteImagesAllowed.Provider value={{ allowed, allow: () => setAllowed(true) }}>
      {children}
    </RemoteImagesAllowed.Provider>
  )
}

// An Image distante would tell its site that the Document is read: it waits for the reader's click.
function SafeImage(props: ComponentProps<"img">) {
  const { allowed, allow } = useContext(RemoteImagesAllowed)
  const url = resolve(props.src)
  const remote = !url || (url.protocol !== "data:" && url.origin !== window.location.origin)
  if (remote && !allowed) {
    return (
      <span className="remote-image">
        <span>Image distante bloquée{props.alt ? ` · ${props.alt}` : ""}</span>
        <button type="button" onClick={allow}>
          Charger les images
        </button>
      </span>
    )
  }
  return <img {...props} />
}

export const safeComponents = { a: SafeLink, img: SafeImage }
