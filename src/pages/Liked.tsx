// src/pages/Liked.tsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Play } from 'lucide-react'
import { api } from '../api/NeteaseAdapter'
import { useUserStore } from '../store/userStore'
import { usePlayerStore } from '../store/playerStore'
import SongList from '../components/SongList'
import type { Song } from '../api/types'

export default function Liked() {
  const navigate = useNavigate()
  const likedIds = useUserStore(s => s.likedIds)
  const [songs, setSongs] = useState<Song[]>([])
  const [loading, setLoading] = useState(true)
  const playAll = usePlayerStore(s => s.playAll)

  useEffect(() => {
    if (!likedIds.length) { setSongs([]); setLoading(false); return }
    let canceled = false
    setLoading(true)
    api.songDetail(likedIds.slice(0, 200))
      .then(list => { if (!canceled) setSongs(list) })
      .catch(err => { if (!canceled) console.error(err) })
      .finally(() => { if (!canceled) setLoading(false) })
    return () => { canceled = true }
  }, [JSON.stringify(likedIds)])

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

      {loading ? (
        <div className="text-neutral-500">加载中...</div>
      ) : songs.length === 0 ? (
        <div className="bg-neutral-900/60 backdrop-blur-xl border border-white/[0.06] rounded-2xl py-16 text-center">
          <div className="text-neutral-300 text-sm mb-1">还没有喜欢的歌曲</div>
          <div className="text-xs text-neutral-500">去歌曲列表点击 ❤️ 添加吧</div>
        </div>
      ) : (
        <>
          {/* 头部卡片：毛玻璃容器 */}
          <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-6 mb-8 p-4 sm:p-5 rounded-2xl bg-neutral-900/60 backdrop-blur-xl border border-white/[0.06]">
            <div className="w-36 h-36 sm:w-48 sm:h-48 rounded-2xl bg-gradient-to-br from-accent to-purple-700 flex items-center justify-center text-5xl sm:text-6xl shadow-[var(--shadow-lg)] ring-1 ring-white/[0.06] shrink-0">
              ❤️
            </div>
            <div className="min-w-0 text-center sm:text-left">
              <div className="text-xs font-medium uppercase tracking-wider text-neutral-400 mb-2">歌单</div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-3 text-white">我喜欢的音乐</h1>
              <div className="text-sm text-neutral-300 mb-4">{songs.length} 首</div>
              <button
                onClick={() => playAll(songs, 0)}
                className="flex items-center gap-2 px-6 py-2.5 bg-accent-gradient hover:brightness-110 rounded-full text-sm font-medium transition-all shadow-[var(--shadow-accent)] mx-auto sm:mx-0"
                aria-label="播放全部"
              >
                <Play size={16} fill="currentColor" /> 播放全部
              </button>
            </div>
          </div>

          <SongList songs={songs} />
        </>
      )}
    </div>
  )
}