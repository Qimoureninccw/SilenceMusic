// src/store/bgImageStore.ts
import { create } from 'zustand'

const URL_KEY = 'bgImage.url'
const BLUR_KEY = 'bgImage.blur'
const OPACITY_KEY = 'bgImage.opacity'
const BG_API = 'https://api.yppp.net/pc'

function readNum(key: string, fallback: number) {
  try {
    const v = localStorage.getItem(key)
    if (v == null) return fallback
    const n = Number(v)
    return Number.isFinite(n) ? n : fallback
  } catch {
    return fallback
  }
}

interface BgImageState {
  url: string | null
  blur: number          // 0-40 px
  opacity: number       // 0-1
  loading: boolean
  error: boolean
  setBlur: (v: number) => void
  setOpacity: (v: number) => void
  refresh: () => Promise<void>
  clear: () => void
}

export const useBgImageStore = create<BgImageState>((set, get) => ({
  url: (() => {
    try { return sessionStorage.getItem(URL_KEY) } catch { return null }
  })(),
  blur: readNum(BLUR_KEY, 12),
  opacity: readNum(OPACITY_KEY, 0.35),
  loading: false,
  error: false,

  setBlur: (v) => {
    set({ blur: v })
    try { localStorage.setItem(BLUR_KEY, String(v)) } catch {}
  },
  setOpacity: (v) => {
    set({ opacity: v })
    try { localStorage.setItem(OPACITY_KEY, String(v)) } catch {}
  },

  refresh: async () => {
    set({ loading: true, error: false })
    try {
      // 加时间戳避免缓存；API 直接返回图片，用 fetch 拿 blob 更稳
      const res = await fetch(`${BG_API}?t=${Date.now()}`, { cache: 'no-store' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const blob = await res.blob()
      const objUrl = URL.createObjectURL(blob)
      // 释放旧 blob
      const old = get().url
      if (old?.startsWith('blob:')) URL.revokeObjectURL(old)
      set({ url: objUrl, loading: false, error: false })
      try { sessionStorage.setItem(URL_KEY, objUrl) } catch {}
    } catch (err) {
      console.warn('[bgImage] 加载失败', err)
      set({ loading: false, error: true })
    }
  },

  clear: () => {
    const old = get().url
    if (old?.startsWith('blob:')) URL.revokeObjectURL(old)
    set({ url: null, error: false })
    try { sessionStorage.removeItem(URL_KEY) } catch {}
  },
}))