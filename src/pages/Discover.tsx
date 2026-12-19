// src/pages/Discover.tsx
import { useEffect, useRef, useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Play, Sparkles, Music2, ChevronLeft, ChevronRight } from 'lucide-react'
import { api } from '../api/NeteaseAdapter'
import { usePlayerStore } from '../store/playerStore'
import type { Playlist, Song } from '../api/types'

/* ============ Banner 类型 ============ */
interface BannerItem {
  targetId: number
  bigImageUrl: string
  imageUrl: string
  targetType: number
  typeTitle: string
  url: string
}

const BANNER_API = 'https://silence-music-api.de5.net/banner'

/* ============ 工具 ============ */
function toHttps(url?: string) {
  return (url || '').replace(/^http:/, 'https:')
}

function formatCount(n?: number) {
  if (!n || n < 0) return ''
  if (n >= 100000000) return `${(n / 100000000).toFixed(1)}亿`
  if (n >= 10000) return `${(n / 10000).toFixed(1)}万`
  return String(n)
}

/* ============ 区块标题 ============ */
function SectionTitle({
  icon,
  children,
  action,
}: {
  icon?: React.ReactNode
  children: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between mb-5">
      <h2 className="text-lg md:text-xl font-bold tracking-tight flex items-center gap-2">
        {icon}
        {children}
      </h2>
      {action}
    </div>
  )
}

/* ============ 封面卡片 ============ */
function CoverCard({
  cover,
  title,
  subtitle,
  onClick,
  to,
}: {
  cover: string
  title: string
  subtitle?: string
  onClick?: () => void
  to?: string
}) {
  const inner = (
    <div className="group cursor-pointer">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-neutral-800/60 ring-1 ring-white/[0.04] transition-all duration-300 group-hover:ring-white/[0.12] group-hover:-translate-y-0.5">
        {cover.startsWith('http') ? (
          <img
            src={`${cover}?param=300y300`}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-neutral-600 text-xs">无封面</div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
        {onClick && (
          <button
            onClick={(e) => { e.stopPropagation(); onClick() }}
            className="absolute bottom-2.5 right-2.5 w-10 h-10 rounded-full bg-accent text-white flex items-center justify-center opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300 shadow-[var(--shadow-accent)] hover:brightness-110"
            title="播放"
            aria-label={`播放 ${title}`}
          >
            <Play size={18} fill="currentColor" className="ml-0.5" />
          </button>
        )}
      </div>
      <div className="mt-2.5 text-sm font-medium line-clamp-2 text-neutral-100 group-hover:text-white transition-colors">
        {title}
      </div>
      {subtitle && <div className="text-xs text-neutral-500 line-clamp-1 mt-0.5">{subtitle}</div>}
    </div>
  )
  return to ? <Link to={to}>{inner}</Link> : <div onClick={onClick}>{inner}</div>
}

function CardSkeleton() {
  return (
    <div className="space-y-2">
      <div className="aspect-square rounded-xl bg-neutral-800/70" />
      <div className="h-3 w-3/4 bg-neutral-800/70 rounded" />
      <div className="h-2.5 w-1/2 bg-neutral-800/70 rounded" />
    </div>
  )
}

/* ============ Banner 轮播 ============ */
function BannerCarousel() {
  const navigate = useNavigate()
  const [banners, setBanners] = useState<BannerItem[]>([])
  const [loading, setLoading] = useState(true)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const touchStartX = useRef<number | null>(null)
  const timerRef = useRef<number | null>(null)

  // 拉取 banner
  useEffect(() => {
    let canceled = false
    fetch(BANNER_API)
      .then(r => r.json())
      .then(data => {
        if (canceled) return
        const list: BannerItem[] = Array.isArray(data?.banners) ? data.banners : []
        setBanners(list.filter(b => b && (b.bigImageUrl || b.imageUrl)))
      })
      .catch(err => { if (!canceled) console.warn('[Banner]', err) })
      .finally(() => { if (!canceled) setLoading(false) })
    return () => { canceled = true }
  }, [])

  // 自动轮播
  useEffect(() => {
    if (loading || paused || banners.length <= 1) return
    timerRef.current = window.setInterval(() => {
      setIndex(i => (i + 1) % banners.length)
    }, 5000)
    return () => { if (timerRef.current) window.clearInterval(timerRef.current) }
  }, [loading, paused, banners.length])

  const go = useCallback((dir: -1 | 1) => {
    setIndex(i => (i + dir + banners.length) % banners.length)
  }, [banners.length])

  const handleClick = (b: BannerItem) => {
    const url = b.url || ''
    if (url.startsWith('orpheus://album/')) {
      const id = url.replace('orpheus://album/', '')
      if (id) navigate(`/album/${id}`)
    } else if (url.startsWith('orpheus://song/')) {
      const id = url.replace('orpheus://song/', '')
      if (id) navigate(`/song/${id}`)
    } else if (url.startsWith('orpheus://playlist/')) {
      const id = url.replace('orpheus://playlist/', '')
      if (id) navigate(`/playlist/${id}`)
    } else if (/^https?:\/\//.test(url)) {
      window.open(url, '_blank', 'noopener,noreferrer')
    }
  }

  // 加载骨架
  if (loading) {
    return (
      <div className="mb-10">
        <div className="aspect-[16/6] md:aspect-[16/5] rounded-2xl bg-neutral-800/70 animate-pulse" />
      </div>
    )
  }

  if (banners.length === 0) return null

  return (
    <div
      className="relative mb-10 group"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={e => { touchStartX.current = e.touches[0].clientX; setPaused(true) }}
      onTouchEnd={e => {
        const start = touchStartX.current
        touchStartX.current = null
        setPaused(false)
        if (start == null) return
        const dx = e.changedTouches[0].clientX - start
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
      }}
    >
      {/* 轨道 */}
      <div className="relative aspect-[16/6] md:aspect-[16/5] rounded-2xl overflow-hidden bg-neutral-900/60 ring-1 ring-white/[0.06]">
        <div
          className="flex h-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {banners.map((b, i) => {
            const src = toHttps(b.bigImageUrl || b.imageUrl)
            return (
              <div
                key={`${b.targetId}-${i}`}
                className="relative w-full h-full shrink-0 cursor-pointer"
                onClick={() => handleClick(b)}
                role="button"
                tabIndex={0}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick(b) } }}
                aria-label={`${b.typeTitle || 'Banner'}：${b.targetId}`}
              >
                {src.startsWith('http') ? (
                  <img
                    src={src}
                    alt={b.typeTitle || 'banner'}
                    className="w-full h-full object-cover"
                    loading={i === 0 ? 'eager' : 'lazy'}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-neutral-600 text-xs">无图</div>
                )}

                {/* 底部渐变 + 标题 */}
                <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 via-black/20 to-transparent pointer-events-none" />
                {b.typeTitle && (
                  <div className="absolute left-4 bottom-4 md:left-6 md:bottom-5">
                    <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-medium bg-accent/90 text-white shadow-[var(--shadow-accent)]">
                      {b.typeTitle}
                    </span>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* 左右箭头 */}
        {banners.length > 1 && (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); go(-1) }}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm"
              aria-label="上一张"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); go(1) }}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm"
              aria-label="下一张"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}

        {/* 圆点指示 */}
        {banners.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
            {banners.map((_, i) => (
              <button
                key={i}
                onClick={(e) => { e.stopPropagation(); setIndex(i) }}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? 'w-5 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/80'
                }`}
                aria-label={`第 ${i + 1} 张`}
                aria-current={i === index}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/* ============ 页面 ============ */
export default function Discover() {
  const [playlists, setPlaylists] = useState<Playlist[]>([])
  const [newsongs, setNewsongs] = useState<Song[]>([])
  const [loading, setLoading] = useState(true)
  const playAll = usePlayerStore(s => s.playAll)

  useEffect(() => {
    let canceled = false
    Promise.all([api.personalized(18), api.personalizedNewSong(12)])
      .then(([pl, ns]) => {
        if (canceled) return
        setPlaylists(
          (pl ?? []).filter(p => p && (p.coverImgUrl || (p as any).picUrl)),
        )
        setNewsongs((ns ?? []).slice(0, 12))
      })
      .catch(err => { if (!canceled) console.error('[Discover]', err) })
      .finally(() => { if (!canceled) setLoading(false) })
    return () => { canceled = true }
  }, [])

  if (loading) {
    return (
      <div className="p-6 space-y-12 animate-pulse">
        <div className="aspect-[16/6] md:aspect-[16/5] rounded-2xl bg-neutral-800/70" />
        <section>
          <div className="h-6 w-32 bg-neutral-800/70 rounded mb-5" />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
          </div>
        </section>
        <section>
          <div className="h-6 w-28 bg-neutral-800/70 rounded mb-5" />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-12 animate-fade-up">
      {/* Banner */}
      <BannerCarousel />

      {/* 推荐歌单 */}
      <section>
        <SectionTitle
          icon={<Sparkles size={18} className="text-accent" />}
          action={
            <Link to="/toplist" className="text-xs text-neutral-500 hover:text-white transition-colors">
              更多 →
            </Link>
          }
        >
          推荐歌单
        </SectionTitle>

        {playlists.length === 0 ? (
          <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl py-16 text-center text-neutral-500 text-sm">
            暂无推荐歌单
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 stagger">
            {playlists.map(p => {
              const cover = (p.coverImgUrl || (p as any).picUrl || '').replace(/^http:/, 'https:')
              const count = formatCount((p as any).playCount)
              return (
                <CoverCard
                  key={p.id}
                  cover={cover}
                  title={p.name}
                  subtitle={count ? `${count} 次播放` : undefined}
                  to={`/playlist/${p.id}`}
                />
              )
            })}
          </div>
        )}
      </section>

      {/* 新歌速递 */}
      <section>
        <SectionTitle
          icon={<Music2 size={18} className="text-accent" />}
          action={
            <Link to="/search" className="text-xs text-neutral-500 hover:text-white transition-colors">
              去搜索 →
            </Link>
          }
        >
          新歌速递
        </SectionTitle>

        {newsongs.length === 0 ? (
          <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl py-16 text-center text-neutral-500 text-sm">
            暂无新歌
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 stagger">
            {newsongs.map((s, index) => {
              const cover = (s.al?.picUrl || '').replace(/^http:/, 'https:')
              const artists = Array.isArray(s.ar) && s.ar.length > 0
                ? s.ar.map(a => a?.name).filter(Boolean).join(' / ')
                : '未知歌手'
              return (
                <CoverCard
                  key={s.id}
                  cover={cover}
                  title={s.name}
                  subtitle={artists}
                  onClick={() => playAll(newsongs, index)}
                />
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}