// src/api/music.ts
const BASE = 'https://silence-music-api.de5.net'

let guestCookiePromise: Promise<string> | null = null

function getCookieFromResponse(res: Response): string | null {
  // 有些接口会把 cookie 放在 body.cookie，有些在 Set-Cookie
  const sc = res.headers.get('set-cookie')
  if (sc) {
    const m = sc.match(/MUSIC_U=[^;]+/) || sc.match(/NMTID=[^;]+/)
    if (m) return m[0]
  }
  return null
}

/** 获取游客 cookie（只请求一次，缓存） */
export async function ensureGuestCookie(): Promise<string> {
  if (guestCookiePromise) return guestCookiePromise
  guestCookiePromise = (async () => {
    try {
      const res = await fetch(`${BASE}/register/anonimous`, { credentials: 'include' })
      const data = await res.json().catch(() => null)
      const cookie: string =
        data?.cookie ||
        data?.data?.cookie ||
        data?.account?.cookie ||
        getCookieFromResponse(res) ||
        ''
      if (cookie) {
        try { localStorage.setItem('guestCookie', cookie) } catch {}
      }
      return cookie
    } catch {
      try { return localStorage.getItem('guestCookie') || '' } catch { return '' }
    }
  })()
  return guestCookiePromise
}

function getStoredCookie(): string {
  try { return localStorage.getItem('guestCookie') || '' } catch { return '' }
}

async function request<T>(path: string, params?: Record<string, string | number | boolean>): Promise<T> {
  const cookie = await ensureGuestCookie() || getStoredCookie()
  const qs = new URLSearchParams()
  if (params) {
    Object.entries(params).forEach(([k, v]) => qs.set(k, String(v)))
  }
  if (cookie) qs.set('cookie', cookie)
  const url = `${BASE}${path}${qs.toString() ? `?${qs.toString()}` : ''}`
  const res = await fetch(url, { credentials: 'include' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = await res.json()
  if (data?.code && data.code !== 200) {
    throw new Error(data.message || `code ${data.code}`)
  }
  return data as T
}

export interface DailySong {
  id: number
  name: string
  ar?: { id: number; name: string }[]
  al?: { id: number; name: string; picUrl?: string }
  dt?: number
}

export interface DailyPlaylist {
  id: number
  name: string
  picUrl?: string
  coverImgUrl?: string
  playCount?: number
}

export async function getRecommendSongs(afresh = false): Promise<DailySong[]> {
  const data = await request<{ data?: { dailySongs?: DailySong[] }; recommend?: DailySong[] }>(
    '/recommend/songs',
    afresh ? { afresh: true } : undefined,
  )
  return data?.data?.dailySongs ?? data?.recommend ?? []
}

export async function getRecommendResource(): Promise<DailyPlaylist[]> {
  const data = await request<{ recommend?: DailyPlaylist[] }>('/recommend/resource')
  return data?.recommend ?? []
}