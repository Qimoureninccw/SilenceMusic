// src/store/bgImageStore.ts
import { create } from 'zustand'
import { getYpppParam, getUapisType } from '../utils/device'

const URL_KEY = 'bgImage.url'
const SOURCE_KEY = 'bgImage.source'
const BLUR_KEY = 'bgImage.blur'
const OPACITY_KEY = 'bgImage.opacity'

const TEST_API = 'https://api.yppp.net/test'
const YPPP_JSON = () => `https://api.yppp.net/${getYpppParam()}?return=json`
const YPPP_IMG = () => `https://api.yppp.net/${getYpppParam()}`
const UAPIS_IMG = () => `https://uapis.cn/api/v1/random/image/?category=acg&type=${getUapisType()}`

type BgSource = 'yppp' | 'uapis' | null

function readNum(key: string, fallback: number) {
  try {
    const v = localStorage.getItem(key)
    if (v == null) return fallback
    const n = Number(v)
    return Number.isFinite(n) ? n : fallback
  } catch { return fallback }
}

function toHttps(url?: string) {
  return (url || '').replace(/^http:/, 'https:')
}

function readSource(): BgSource {
  try {
    const v = sessionStorage.getItem(SOURCE_KEY)
    return v === 'yppp' || v === 'uapis' ? v : null
  } catch { return null }
}

interface BgImageState {
  url: string | null
  blur: number
  opacity: number
  loading: boolean
  error: boolean
  source: BgSource
  setBlur: (v: number) => void
  setOpacity: (v: number) => void
  refresh: () => Promise<void>
  clear: () => void
  markError: () => void
}

async function checkYppp(): Promise<boolean> {
  try {
    const res = await fetch(`${TEST_API}?t=${Date.now()}`, { cache: 'no-store' })
    if (!res.ok) return false
    const text = await res.text()
    return text.trim() === 'Hello World'
  } catch {
    return false
  }
}

async function fetchYpppImage(): Promise<string> {
  try {
    const res = await fetch(`${YPPP_JSON()}&t=${Date.now()}`, { cache: 'no-store' })
    if (!res.ok) throw new Error(`yppp json HTTP ${res.status}`)
    const data = await res.json()
    const raw: string | undefined = data?.acgurl
    if (!raw) throw new Error('yppp no acgurl')
    return toHttps(raw)
  } catch (err) {
    console.warn('[bgImage] yppp json 失败，改用直图 URL', err)
    return `${YPPP_IMG()}?t=${Date.now()}`
  }
}

export const useBgImageStore = create<BgImageState>((set) => ({
  url: (() => {
    try { return sessionStorage.getItem(URL_KEY) } catch { return null }
  })(),
  blur: readNum(BLUR_KEY, 12),
  opacity: readNum(OPACITY_KEY, 0.35),
  loading: false,
  error: false,
  source: readSource(),

  setBlur: (v) => {
    set({ blur: v })
    try { localStorage.setItem(BLUR_KEY, String(v)) } catch {}
  },
  setOpacity: (v) => {
    set({ opacity: v })
    try { localStorage.setItem(OPACITY_KEY, String(v)) } catch {}
  },

  refresh: async () => {
    set({ loading: true, error: false, source: null })
    try {
      const ypppOk = await checkYppp()
      if (ypppOk) {
        try {
          const url = await fetchYpppImage()
          set({ url, loading: false, error: false, source: 'yppp' })
          try {
            sessionStorage.setItem(URL_KEY, url)
            sessionStorage.setItem(SOURCE_KEY, 'yppp')
          } catch {}
          return
        } catch (err) {
          console.warn('[bgImage] yppp 取图失败，切备用源', err)
        }
      }

      const url = `${UAPIS_IMG()}&t=${Date.now()}`
      set({ url, loading: false, error: false, source: 'uapis' })
      try {
        sessionStorage.setItem(URL_KEY, url)
        sessionStorage.setItem(SOURCE_KEY, 'uapis')
      } catch {}
    } catch (err) {
      console.warn('[bgImage] 全部源失败', err)
      set({ loading: false, error: true, source: null })
    }
  },

  clear: () => {
    set({ url: null, error: false, source: null })
    try {
      sessionStorage.removeItem(URL_KEY)
      sessionStorage.removeItem(SOURCE_KEY)
    } catch {}
  },

  markError: () => {
    set({ error: true, source: null })
  },
}))