// src/pages/Search.tsx
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search as SearchIcon, X, Flame } from 'lucide-react'
import { api } from '../api/NeteaseAdapter'
import SongList from '../components/SongList'
import type { Song } from '../api/types'

export default function Search() {
  const [params, setParams] = useSearchParams()
  const initialKw = params.get('kw') ?? ''
  const [kw, setKw] = useState(initialKw)
  const [songs, setSongs] = useState<Song[]>([])
  const [loading, setLoading] = useState(false)
  const [hot, setHot] = useState<{ searchWord: string }[]>([])
  const timer = useRef<number | null>(null)
  const requestIdRef = useRef(0)

  // 加载热搜
  useEffect(() => {
    let canceled = false
    api.hotSearch()
      .then(list => { if (!canceled) setHot(list) })
      .catch(() => {})
    return () => { canceled = true }
  }, [])

  // 防抖搜索
  useEffect(() => {
    if (timer.current) window.clearTimeout(timer.current)
    const q = kw.trim()
    if (!q) {
      setSongs([])
      setLoading(false)
      return
    }

    timer.current = window.setTimeout(async () => {
      const requestId = ++requestIdRef.current
      setLoading(true)
      try {
        const r = await api.search(q, { limit: 30 })
        if (requestId !== requestIdRef.current) return
        setSongs(r.songs)
        setParams({ kw: q }, { replace: true })
      } catch (err) {
        if (requestId === requestIdRef.current) {
          console.error('[Search]', err)
          setSongs([])
        }
      } finally {
        if (requestId === requestIdRef.current) setLoading(false)
      }
    }, 400)

    return () => { if (timer.current) window.clearTimeout(timer.current) }
  }, [kw, setParams])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setKw('')
    }
  }

  return (
    <div className="p-6 animate-fade-up">
      {/* 搜索框 */}
      <div className="max-w-2xl mb-8">
        <div className="relative group">
          <SearchIcon
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500 group-focus-within:text-accent transition-colors pointer-events-none"
          />
          <input
            autoFocus
            value={kw}
            onChange={e => setKw(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="搜索歌曲、歌手、专辑..."
            className="w-full bg-neutral-900/60 border border-white/[0.08] hover:border-white/[0.12] focus:border-accent/50 rounded-full pl-11 pr-11 py-3 text-sm outline-none focus:ring-2 focus:ring-accent/20 placeholder:text-neutral-500 transition-all"
            aria-label="搜索"
          />
          {kw && (
            <button
              onClick={() => setKw('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-neutral-500 hover:text-white hover:bg-white/[0.08] transition-colors"
              title="清空"
              aria-label="清空搜索"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* 热搜（没输入时显示） */}
      {!kw.trim() && hot.length > 0 && (
        <section className="mb-8 max-w-2xl">
          <h3 className="text-xs font-medium uppercase tracking-wider text-neutral-500 mb-3 flex items-center gap-2">
            <Flame size={14} className="text-accent" />
            热门搜索
          </h3>
          <div className="flex flex-wrap gap-2">
            {hot.map((h, i) => {
              const top = i < 3
              return (
                <button
                  key={i}
                  onClick={() => setKw(h.searchWord)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm transition-colors border ${
                    top
                      ? 'bg-accent/10 border-accent/30 text-accent hover:bg-accent/20'
                      : 'bg-white/[0.04] border-white/[0.06] text-neutral-300 hover:bg-white/[0.08] hover:text-white'
                  }`}
                >
                  <span className={`text-xs tabular-nums ${top ? 'text-accent/70' : 'text-neutral-500'}`}>
                    {i + 1}
                  </span>
                  {h.searchWord}
                </button>
              )
            })}
          </div>
        </section>
      )}

      {/* 搜索结果 */}
      {loading && (
        <div className="max-w-2xl space-y-3 animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-neutral-900/40">
              <div className="w-10 h-10 rounded-lg bg-neutral-800/70 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-1/2 bg-neutral-800/70 rounded" />
                <div className="h-3 w-1/3 bg-neutral-800/70 rounded" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && songs.length > 0 && (
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-neutral-500 mb-3">
            找到 {songs.length} 首歌曲
          </div>
          <SongList songs={songs} />
        </div>
      )}

      {!loading && kw.trim() && songs.length === 0 && (
        <div className="max-w-2xl bg-neutral-900/60 border border-white/[0.06] rounded-2xl py-16 text-center">
          <div className="text-neutral-300 text-sm mb-1">没有找到相关歌曲</div>
          <div className="text-xs text-neutral-500">换个关键词试试，或检查拼写</div>
        </div>
      )}
    </div>
  )
}