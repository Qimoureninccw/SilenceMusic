// src/store/customBgStore.ts
import { create } from 'zustand'

const DB_NAME = 'silence-music'
const STORE_NAME = 'customBg'
const KEY = 'bg'

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function idbSet(blob: Blob) {
  const db = await openDB()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).put(blob, KEY)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}

async function idbGet(): Promise<Blob | null> {
  const db = await openDB()
  const blob = await new Promise<Blob | null>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const req = tx.objectStore(STORE_NAME).get(KEY)
    req.onsuccess = () => resolve((req.result as Blob) ?? null)
    req.onerror = () => reject(req.error)
  })
  db.close()
  return blob
}

async function idbDelete() {
  const db = await openDB()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).delete(KEY)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}

interface CustomBgState {
  objectUrl: string | null
  loading: boolean
  setFromFile: (file: File) => Promise<void>
  loadFromDB: () => Promise<void>
  clear: () => Promise<void>
}

export const useCustomBgStore = create<CustomBgState>((set, get) => ({
  objectUrl: null,
  loading: false,

  setFromFile: async (file) => {
    if (!file.type.startsWith('image/')) return
    set({ loading: true })
    try {
      await idbSet(file)
      const old = get().objectUrl
      if (old) URL.revokeObjectURL(old)
      const url = URL.createObjectURL(file)
      set({ objectUrl: url, loading: false })
    } catch (err) {
      console.warn('[customBg] 保存失败', err)
      set({ loading: false })
    }
  },

  loadFromDB: async () => {
    try {
      const blob = await idbGet()
      if (!blob) return
      const old = get().objectUrl
      if (old) URL.revokeObjectURL(old)
      set({ objectUrl: URL.createObjectURL(blob) })
    } catch (err) {
      console.warn('[customBg] 读取失败', err)
    }
  },

  clear: async () => {
    try { await idbDelete() } catch {}
    const old = get().objectUrl
    if (old) URL.revokeObjectURL(old)
    set({ objectUrl: null })
  },
}))