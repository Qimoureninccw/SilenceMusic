// src/pages/MyMusic.tsx
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, ListMusic, History, Plus, Play } from 'lucide-react'
import { api } from '../api/NeteaseAdapter'
import { useUserStore } from '../store/userStore'
import { usePlayerStore } from '../store/playerStore'
import type { Song } from '../api/types'

export default function MyMusic() {
  const { likedIds, playlists, history, createPlaylist } = useUserStore()
  const playAll = usePlayerStore(s => s.playAll)
  const [likedSongs, setLikedSongs] = useState<Song[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!likedIds.length) {
      setLikedSongs([])
      setLoading(false)
      return
    }
    let canceled = false
    setLoading(true)
    // 取最新的 10 首：假设 likedIds 是「越靠后越新」的存储顺序
    const latestIds = likedIds.slice(-10).reverse()
    api.songDetail(latestIds)
      .then(list => {
        if (canceled) return
        // 按 latestIds 顺序重排，避免接口返回顺序不一致
        const map = new Map(list.map(s => [s.id, s]))
        const ordered = latestIds.map(id => map.get(id)).filter((s): s is Song => !!s)
        setLikedSongs(ordered)
      })
      .catch(err => console.error(err))
      .finally(() => { if (!canceled) setLoading(false) })
    return () => { canceled = true }
  }, [JSON.stringify(likedIds)])

  return (
    <div className="p-6 space-y-10 animate-fade-up">
      <section>
        <h2 className="text-xl font-semibold mb-4">我的音乐</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {/* 我喜欢的音乐 */}
          <Link
            to="/liked"
            className="group flex flex-col items-center gap-3 p-6 bg-neutral-900/60 border border-white/[0.06] hover:bg-neutral-800/80 hover:border-white/[0.12] rounded-2xl transition-all duration-300 hover:-translate-y-0.5"
          >
            <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center transition-transform group-hover:scale-110">
              <Heart className="text-accent" size={24} fill="currentColor" />
            </div>
            <div className="text-sm font-medium">我喜欢的音乐</div>
            <div className="text-xs text-neutral-500">{likedIds.length} 首</div>
          </Link>

          {/* 最近播放 */}
          <Link
            to="/history"
            className="group flex flex-col items-center gap-3 p-6 bg-neutral-900/60 border border-white/[0.06] hover:bg-neutral-800/80 hover:border-white/[0.12] rounded-2xl transition-all duration-300 hover:-translate-y-0.5"
          >
            <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center transition-transform group-hover:scale-110">
              <History className="text-blue-400" size={24} />
            </div>
            <div className="text-sm font-medium">最近播放</div>
            <div className="text-xs text-neutral-500">{history.length} 首</div>
          </Link>
        </div>
      </section>

      {/* 我的歌单 */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">我的歌单</h2>
          <button
            onClick={() => {
              const name = prompt('歌单名称')
              if (name) createPlaylist(name)
            }}
            className="flex items-center gap-1 text-sm text-neutral-400 hover:text-white transition-colors"
          >
            <Plus size={16} /> 新建歌单
          </button>
        </div>

        {playlists.length === 0 ? (
          <div className="text-neutral-500 text-sm py-8 text-center bg-neutral-900/60 border border-white/[0.06] rounded-2xl">
            还没有歌单，点上方「新建歌单」创建一个
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {playlists.map(p => (
              <Link
                key={p.id}
                to={`/local-playlist/${p.id}`}
                className="group cursor-pointer"
              >
                <div className="aspect-square bg-gradient-to-br from-neutral-800 to-neutral-900 rounded-xl flex items-center justify-center ring-1 ring-white/[0.05] group-hover:ring-white/[0.12] transition-all group-hover:-translate-y-0.5">
                  <ListMusic size={40} className="text-neutral-600 group-hover:text-neutral-400 transition-colors" />
                </div>
                <div className="mt-2 text-sm line-clamp-2">{p.name}</div>
                <div className="text-xs text-neutral-500">{p.songIds.length} 首</div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 喜欢的最新 10 首 */}
      {likedIds.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">喜欢的最新 10 首</h2>
            <Link to="/liked" className="text-sm text-neutral-400 hover:text-white transition-colors">
              查看全部 →
            </Link>
          </div>

          {loading ? (
            <div className="text-sm text-neutral-500 py-6">加载中...</div>
          ) : likedSongs.length === 0 ? (
            <div className="text-sm text-neutral-500 py-6">暂无喜欢的歌曲</div>
          ) : (
            <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl divide-y divide-white/[0.04] overflow-hidden">
              {likedSongs.map((s, index) => {
                const cover = (s.al?.picUrl || '').replace(/^http:/, 'https:')
                const artists = Array.isArray(s.ar) && s.ar.length > 0
                  ? s.ar.map(a => a?.name).filter(Boolean).join(' / ')
                  : '未知歌手'
                return (
                  <button
                    key={s.id}
                    onClick={() => playAll(likedSongs, index)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-white/[0.04] transition-colors group"
                  >
                    <span className="w-5 text-xs text-neutral-500 tabular-nums shrink-0">
                      {index + 1}
                    </span>
                    <div className="w-10 h-10 rounded-lg overflow-hidden bg-neutral-800 shrink-0">
                      {cover.startsWith('http') ? (
                        <img
                          src={`${cover}?param=100y100`}
                          alt={s.name}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-neutral-600 text-[10px]">
                          无封面
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm truncate text-neutral-100 group-hover:text-white transition-colors">
                        {s.name}
                      </div>
                      <div className="text-xs text-neutral-500 truncate">{artists}</div>
                    </div>
                    <Play
                      size={16}
                      className="text-neutral-500 opacity-0 group-hover:opacity-100 group-hover:text-accent transition-all shrink-0"
                      fill="currentColor"
                    />
                  </button>
                )
              })}
            </div>
          )}
        </section>
      )}
    </div>
  )
}