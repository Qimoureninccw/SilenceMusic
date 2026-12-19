// src/pages/ArtistDetail.tsx
import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { ArrowLeft, Play, Share2, Mic2 } from 'lucide-react'
import { api } from '../api/NeteaseAdapter'
import { usePlayerStore } from '../store/playerStore'
import SongList from '../components/SongList'
import { shareLink } from '../utils/share'
import type { Album, Song } from '../api/types'

type Tab = 'hot' | 'albums' | 'desc'

const TABS: { key: Tab; label: string }[] = [
  { key: 'hot', label: '热门歌曲' },
  { key: 'albums', label: '专辑' },
  { key: 'desc', label: '歌手简介' },
]

export default function ArtistDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const playAll = usePlayerStore(s => s.playAll)

  const [tab, setTab] = useState<Tab>('hot')
  const [detail, setDetail] = useState<any>(null)
  const [hotSongs, setHotSongs] = useState<Song[]>([])
  const [albums, setAlbums] = useState<Album[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    let canceled = false
    setLoading(true)
    Promise.all([
      api.artistDetail(+id),
      api.artistTopSong(+id),
      api.artistAlbum(+id, 50),
    ])
      .then(([d, s, a]) => {
        if (canceled) return
        setDetail(d)
        setHotSongs(s ?? [])
        setAlbums(a.hotAlbums ?? [])
      })
      .catch(err => { if (!canceled) console.error('[ArtistDetail]', err) })
      .finally(() => { if (!canceled) setLoading(false) })
    return () => { canceled = true }
  }, [id])

  // 加载骨架
  if (loading) {
    return (
      <div className="p-6 animate-pulse">
        <div className="w-9 h-9 rounded-full bg-neutral-800/70 mb-4" />
        <div className="flex flex-col md:flex-row gap-6 mb-8">
          <div className="w-32 h-32 md:w-40 md:h-40 rounded-full bg-neutral-800/70 shrink-0 mx-auto md:mx-0" />
          <div className="flex-1 flex flex-col justify-end gap-3 min-w-0">
            <div className="h-3 w-12 bg-neutral-800/70 rounded mx-auto md:mx-0" />
            <div className="h-7 md:h-8 w-2/3 bg-neutral-800/70 rounded mx-auto md:mx-0" />
            <div className="h-3.5 w-1/3 bg-neutral-800/70 rounded mx-auto md:mx-0" />
            <div className="h-3.5 w-1/4 bg-neutral-800/70 rounded mx-auto md:mx-0" />
            <div className="flex gap-3 mt-2 justify-center md:justify-start">
              <div className="h-10 w-32 rounded-full bg-neutral-800/70" />
              <div className="h-10 w-24 rounded-full bg-neutral-800/70" />
            </div>
          </div>
        </div>
        <div className="flex gap-6 border-b border-white/[0.06] mb-6 pb-3">
          <div className="h-4 w-16 bg-neutral-800/70 rounded" />
          <div className="h-4 w-12 bg-neutral-800/70 rounded" />
          <div className="h-4 w-16 bg-neutral-800/70 rounded" />
        </div>
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-12 rounded-xl bg-neutral-900/40" />
          ))}
        </div>
      </div>
    )
  }

  // 空态
  if (!detail) {
    return (
      <div className="p-6">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-full hover:bg-white/[0.08] text-neutral-400 hover:text-white transition-colors mb-4"
          title="返回"
          aria-label="返回"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl py-16 text-center">
          <Mic2 size={40} className="mx-auto text-neutral-700 mb-3" />
          <div className="text-neutral-300 text-sm mb-1">歌手不存在</div>
          <div className="text-xs text-neutral-500 mb-5">它可能已被删除或链接有误</div>
          <button
            onClick={() => navigate(-1)}
            className="px-5 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] text-sm transition-colors"
          >
            返回上一页
          </button>
        </div>
      </div>
    )
  }

  const artist = detail.artist ?? {}
  const cover = (artist.cover || artist.picUrl || '').replace(/^http:/, 'https:')
  const hasCover = cover.startsWith('http')

  return (
    <div className="p-6 animate-fade-up">
      <button
        onClick={() => navigate(-1)}
        className="p-2 rounded-full hover:bg-white/[0.08] text-neutral-400 hover:text-white transition-colors mb-4"
        title="返回"
        aria-label="返回"
      >
        <ArrowLeft size={20} />
      </button>

      {/* 头部 */}
      <div className="flex flex-col md:flex-row gap-6 mb-8">
        <div className="group relative w-32 h-32 md:w-40 md:h-40 rounded-full overflow-hidden bg-neutral-800 shrink-0 mx-auto md:mx-0 shadow-[var(--shadow-lg)] ring-1 ring-white/[0.06]">
          {hasCover ? (
            <img
              src={`${cover}?param=400y400`}
              alt={artist.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-neutral-600 text-xs">
              无头像
            </div>
          )}
          {/* 底部渐变，增强层次 */}
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
        </div>

        <div className="flex flex-col justify-end min-w-0 text-center md:text-left">
          <div className="text-xs font-medium uppercase tracking-wider text-neutral-500 mb-2">
            歌手
          </div>
          <h1 className="text-2xl md:text-4xl font-bold tracking-tight mb-3 line-clamp-2">
            {artist.name}
          </h1>

          {artist.alias?.length > 0 && (
            <div className="text-sm text-neutral-400 mb-2">
              {artist.alias.join(' / ')}
            </div>
          )}

          <div className="text-sm text-neutral-400 mb-5">
            {artist.musicSize ?? 0} 首歌 · {artist.albumSize ?? 0} 张专辑
          </div>

          <div className="flex gap-3 flex-wrap justify-center md:justify-start">
            <button
              disabled={!hotSongs.length}
              onClick={() => playAll(hotSongs, 0)}
              className="flex items-center gap-2 px-6 py-2.5 bg-accent-gradient hover:brightness-110 disabled:opacity-50 disabled:hover:brightness-100 rounded-full text-sm font-medium transition-all shadow-[var(--shadow-accent)]"
              aria-label="播放热门歌曲"
            >
              <Play size={16} fill="currentColor" /> 播放热门 50
            </button>
            <button
              onClick={() => shareLink(`/artist/${id}`, '歌手链接')}
              className="flex items-center gap-2 px-5 py-2.5 bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] rounded-full text-sm transition-colors"
              aria-label="分享歌手"
            >
              <Share2 size={16} /> 分享
            </button>
          </div>
        </div>
      </div>

      {/* Tab 切换 */}
      <div className="flex gap-6 border-b border-white/[0.06] mb-6">
        {TABS.map(t => {
          const active = tab === t.key
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`relative pb-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 rounded-t ${
                active ? 'text-white' : 'text-neutral-400 hover:text-white'
              }`}
              aria-selected={active}
              role="tab"
            >
              {t.label}
              <span
                className={`absolute left-0 right-0 -bottom-px h-0.5 rounded-full transition-all ${
                  active ? 'bg-accent opacity-100' : 'opacity-0'
                }`}
              />
            </button>
          )
        })}
      </div>

      {/* 内容 */}
      {tab === 'hot' && (
        hotSongs.length > 0 ? (
          <SongList songs={hotSongs} />
        ) : (
          <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl py-16 text-center text-neutral-500 text-sm">
            暂无热门歌曲
          </div>
        )
      )}

      {tab === 'albums' && (
        albums.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 stagger">
            {albums.map(a => {
              const ac = (a.picUrl || '').replace(/^http:/, 'https:')
              return (
                <Link key={a.id} to={`/album/${a.id}`} className="group cursor-pointer">
                  <div className="relative aspect-square rounded-xl overflow-hidden bg-neutral-800 ring-1 ring-white/[0.05] transition-all duration-300 group-hover:ring-white/[0.12] group-hover:-translate-y-0.5">
                    {ac.startsWith('http') ? (
                      <img
                        src={`${ac}?param=300y300`}
                        alt={a.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-neutral-600 text-xs">
                        无封面
                      </div>
                    )}
                  </div>
                  <div className="mt-2.5 text-sm font-medium line-clamp-2 text-neutral-100 group-hover:text-white transition-colors">
                    {a.name}
                  </div>
                  {a.publishTime && (
                    <div className="text-xs text-neutral-500 mt-0.5">
                      {new Date(a.publishTime).getFullYear()}
                    </div>
                  )}
                </Link>
              )
            })}
          </div>
        ) : (
          <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl py-16 text-center text-neutral-500 text-sm">
            暂无专辑
          </div>
        )
      )}

      {tab === 'desc' && (
        detail.introduction?.length > 0 ? (
          <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl p-5 max-w-3xl space-y-5">
            {detail.introduction.map((block: any, i: number) => (
              <div key={i}>
                {block.ti && (
                  <div className="text-sm font-semibold text-neutral-100 mb-2">{block.ti}</div>
                )}
                {block.txt && (
                  <p className="text-sm text-neutral-400 leading-relaxed whitespace-pre-wrap">
                    {block.txt}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl py-16 text-center text-neutral-500 text-sm">
            暂无简介
          </div>
        )
      )}
    </div>
  )
}