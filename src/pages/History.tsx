// src/pages/History.tsx
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Play, Trash2, History as HistoryIcon } from 'lucide-react'
import { useUserStore } from '../store/userStore'
import { usePlayerStore } from '../store/playerStore'
import SongList from '../components/SongList'

export default function History() {
  const navigate = useNavigate()
  const history = useUserStore(s => s.history)
  const clearHistory = useUserStore(s => s.clearHistory)
  const playAll = usePlayerStore(s => s.playAll)

  const songs = history.map(h => h.song)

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

      {!songs.length ? (
        <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl py-16 text-center">
          <HistoryIcon size={36} className="mx-auto text-neutral-700 mb-3" />
          <div className="text-neutral-300 text-sm mb-1">还没有播放记录</div>
          <div className="text-xs text-neutral-500">去发现页找点好听的吧</div>
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div className="text-center sm:text-left">
              <h1 className="text-2xl font-bold tracking-tight mb-1">最近播放</h1>
              <div className="text-sm text-neutral-500">{songs.length} 首</div>
            </div>
            <div className="flex gap-3 flex-wrap justify-center sm:justify-end">
              <button
                onClick={() => playAll(songs, 0)}
                className="flex items-center gap-2 px-5 py-2.5 bg-accent-gradient hover:brightness-110 rounded-full text-sm font-medium transition-all shadow-[var(--shadow-accent)]"
                aria-label="播放全部"
              >
                <Play size={16} fill="currentColor" /> 播放全部
              </button>
              <button
                onClick={() => { if (confirm('清空播放记录？')) clearHistory() }}
                className="flex items-center gap-2 px-5 py-2.5 bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] rounded-full text-sm transition-colors"
                aria-label="清空播放记录"
              >
                <Trash2 size={16} /> 清空
              </button>
            </div>
          </div>
          <SongList songs={songs} />
        </>
      )}
    </div>
  )
}