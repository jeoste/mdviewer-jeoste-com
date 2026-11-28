// Récents live on the device only. A missing or blocked IndexedDB leaves the app usable.

export type Recent = {
  name: string
  content: string
  size: number
  openedAt: number
}

const DB_NAME = "mdviewer"
const STORE = "recents"
const LIMIT = 10

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const WEEKDAYS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."]
const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`
  const ko = bytes / 1024
  const rounded = ko < 10 ? Math.round(ko * 10) / 10 : Math.round(ko)
  return `${String(rounded).replace(".", ",")} Ko`
}

export function formatOpenedAt(openedAt: number, now = Date.now()): string {
  const opened = new Date(openedAt)
  const current = new Date(now)
  const ageDays = Math.round((startOfDay(current) - startOfDay(opened)) / DAY)
  if (ageDays <= 0) {
    const delta = now - openedAt
    if (delta < MINUTE) return "à l'instant"
    if (delta < HOUR) return `il y a ${Math.floor(delta / MINUTE)} min`
    return `il y a ${Math.floor(delta / HOUR)} h`
  }
  if (ageDays === 1) return "hier"
  if (ageDays < 7) return `${WEEKDAYS[opened.getDay()]} ${opened.getDate()}`
  return `${opened.getDate()} ${MONTHS[opened.getMonth()]}`
}

export async function listRecents(): Promise<Recent[] | null> {
  try {
    const db = await openDb()
    const items = await request<Recent[]>(db.transaction(STORE, "readonly").objectStore(STORE).getAll())
    db.close()
    return byNewest(items)
  } catch {
    return null
  }
}

export async function rememberRecent(name: string, content: string): Promise<void> {
  const entry: Recent = {
    name,
    content,
    size: new TextEncoder().encode(content).length,
    openedAt: Date.now(),
  }
  try {
    const db = await openDb()
    const tx = db.transaction(STORE, "readwrite")
    const store = tx.objectStore(STORE)
    store.put(entry)
    const all = store.getAll()
    all.onsuccess = () => {
      const extras = byNewest(all.result as Recent[]).slice(LIMIT)
      for (const item of extras) store.delete(item.name)
    }
    await done(tx)
    db.close()
  } catch {
    // Storage refused or silent: the Document still opens.
  }
}

export async function clearRecents(): Promise<boolean> {
  try {
    const db = await openDb()
    const tx = db.transaction(STORE, "readwrite")
    tx.objectStore(STORE).clear()
    await done(tx)
    db.close()
    return true
  } catch {
    return false
  }
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

function byNewest(items: Recent[]) {
  return items.sort((a, b) => b.openedAt - a.openedAt)
}

const OPEN_MS = 1000

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined" || indexedDB === null) {
      reject(new Error("unavailable"))
      return
    }
    let request: IDBOpenDBRequest
    try {
      request = indexedDB.open(DB_NAME, 1)
    } catch (error) {
      reject(error)
      return
    }
    let settled = false
    const timer = setTimeout(() => {
      settled = true
      reject(new Error("unavailable"))
    }, OPEN_MS)
    const fail = (error: unknown) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(error)
    }
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "name" })
    }
    request.onblocked = () => fail(new Error("blocked"))
    request.onsuccess = () => {
      if (settled) {
        request.result.close()
        return
      }
      settled = true
      clearTimeout(timer)
      resolve(request.result)
    }
    request.onerror = () => fail(request.error)
  })
}

function request<T>(query: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    query.onsuccess = () => resolve(query.result)
    query.onerror = () => reject(query.error)
  })
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      try {
        tx.abort()
      } catch {
        // Already finished.
      }
      reject(new Error("unavailable"))
    }, OPEN_MS)
    const finish = (error?: unknown) => {
      clearTimeout(timer)
      if (error) reject(error)
      else resolve()
    }
    tx.oncomplete = () => finish()
    tx.onerror = () => finish(tx.error ?? new Error("unavailable"))
    tx.onabort = () => finish(tx.error ?? new Error("unavailable"))
  })
}
