// src/components/PlayerBar.tsx
import { useNavigate } from 'react-router-dom'
import {
  Play, Pause, SkipBack, SkipForward, Repeat, Repeat1,
  Shuffle, Volume2, ListMusic, Music2,
} from 'lucide-react'
import { usePlayerStore } from '../store/playerStore'
import type { PlayMode } from '../store/playerStore'

function fmt(t: number) {
  if (!t || !isFinite(t)) return '00:00'
  const m = Math.floor(t / 60)
  const s = Math.floor(t % 60)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function ModeIcon({ mode }: { mode: PlayMode }) {
  if (mode === 'shuffle') return <Shuffle size={16} />
  if (mode === 'repeat') return <Repeat size={16} />
  if (mode === 'repeatOne') return <Repeat1 size={16} />
  return <ListMusic size={16} />
}

function toHttps(url?: string) {
  return (url || '').replace(/^http:/, 'https:')
}

export default function PlayerBar() {
  const navigate = useNavigate()
  const {
    queue, currentIndex, playing, currentTime, duration, mode, volume,
    toggle, next, prev, seek, setVolume, setMode,
  } = usePlayerStore()

  const song = currentIndex >= 0 ? queue[currentIndex] : null
  const disabled = !song
  const cover = toHttps(song?.al?.picUrl)
  const artists = song?.ar?.map(a => a.name).filter(Boolean).join(' / ') ?? ''
  const progress = duration > 0 ? Math.min((currentTime / duration) * 100, 100) : 0

  const cycleMode = () => {
    const order: PlayMode[] = ['order', 'repeat', 'repeatOne', 'shuffle']
    const i = order.indexOf(mode)
    setMode(order[(i + 1) % order.length])
  }

  return (
    <div className="shrink-0 border-t border-white/[0.06] bg-neutral-950/70 backdrop-blur-xl backdrop-saturate-150">
      {/* ===== 移动端迷你条 ===== */}
      <div className="md:hidden relative">
        <div className="h-14 flex items-center gap-3 px-3">
          {song ? (
            <button
              onClick={() => navigate('/now-playing')}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
              aria-label="打开全屏播放页"
            >
              <div className="relative w-9 h-9 rounded-lg overflow-hidden bg-neutral-800 shrink-0 ring-1 ring-white/[0.06]">
                {cover.startsWith('http') ? (
                  <img
                    src={`${cover}?param=100y100`}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-neutral-600">
                    <Music2 size={14} />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-neutral-100">
                  {song.name}
                </div>
                <div className="truncate text-xs text-neutral-500 mt-0.5">
                  {artists}
                </div>
              </div>
            </button>
          ) : (
            <div className="flex-1 flex items-center gap-2.5 text-sm text-neutral-500">
              <div className="w-9 h-9 rounded-lg bg-neutral-800/60 ring-1 ring-white/[0.06] flex items-center justify-center">
                <Music2 size={14} className="text-neutral-600" />
              </div>
              未播放
            </div>
          )}

          <button
            onClick={toggle}
            disabled={disabled}
            className="w-10 h-10 rounded-full bg-accent text-white flex items-center justify-center disabled:opacity-30 shrink-0 shadow-[var(--shadow-accent)] hover:brightness-110 transition-all"
            aria-label={playing ? '暂停' : '播放'}
          >
            {playing
              ? <Pause size={18} fill="currentColor" />
              : <Play size={18} fill="currentColor" className="ml-0.5" />
            }
          </button>

          <button
            onClick={next}
            disabled={disabled}
            className="text-neutral-300 hover:text-white disabled:opacity-30 shrink-0 transition-colors"
            aria-label="下一首"
          >
            <SkipForward size={22} />
          </button>
        </div>

        {/* 顶部进度细条 */}
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-white/[0.08]">
          <div
            className="h-full bg-accent transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* ===== 桌面端三段式 ===== */}
      <div className="hidden md:flex h-20 items-center px-4 gap-4">
        {song ? (
          <button
            onClick={() => navigate('/now-playing')}
            className="flex items-center gap-3 w-64 min-w-0 text-left rounded-xl p-1.5 -m-1.5 hover:bg-white/[0.05] transition-colors group"
            aria-label="打开全屏播放页"
          >
            <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-neutral-800 shrink-0 ring-1 ring-white/[0.06] group-hover:ring-white/[0.12] transition-all">
              {cover.startsWith('http') ? (
                <img
                  src={`${cover}?param=100y100`}
                  alt=""
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-neutral-600">
                  <Music2 size={16} />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-neutral-100 group-hover:text-white transition-colors">
                {song.name}
              </div>
              <div className="truncate text-xs text-neutral-500 mt-0.5">
                {artists}
              </div>
            </div>
          </button>
        ) : (
          <div className="w-64 flex items-center gap-3 text-neutral-500 text-sm">
            <div className="w-12 h-12 rounded-lg bg-neutral-800/60 ring-1 ring-white/[0.06] flex items-center justify-center">
              <Music2 size={16} className="text-neutral-600" />
            </div>
            未播放
          </div>
        )}

        <div className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
          <div className="flex items-center gap-5">
            <button
              onClick={prev}
              disabled={disabled}
              className="text-neutral-400 hover:text-white disabled:opacity-30 transition-colors"
              title="上一首"
              aria-label="上一首"
            >
              <SkipBack size={20} />
            </button>
            <button
              onClick={toggle}
              disabled={disabled}
              className="w-10 h-10 rounded-full bg-accent text-white flex items-center justify-center hover:scale-105 transition-transform disabled:opacity-30 disabled:hover:scale-100 shadow-[var(--shadow-accent)] hover:brightness-110"
              title={playing ? '暂停' : '播放'}
              aria-label={playing ? '暂停' : '播放'}
            >
              {playing
                ? <Pause size={18} fill="currentColor" />
                : <Play size={18} fill="currentColor" className="ml-0.5" />
              }
            </button>
            <button
              onClick={next}
              disabled={disabled}
              className="text-neutral-400 hover:text-white disabled:opacity-30 transition-colors"
              title="下一首"
              aria-label="下一首"
            >
              <SkipForward size={20} />
            </button>
          </div>

          <div className="w-full max-w-xl flex items-center gap-2 text-xs text-neutral-400">
            <span className="w-10 text-right tabular-nums">{fmt(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || 0}
              value={currentTime}
              onChange={e => seek(+e.target.value)}
              className="flex-1 player-range cursor-pointer"
              disabled={disabled}
              aria-label="播放进度"
            />
            <span className="w-10 tabular-nums">{fmt(duration)}</span>
          </div>
        </div>

        <div className="w-64 flex items-center justify-end gap-3 text-neutral-400">
          <button
            onClick={cycleMode}
            className="hover:text-white p-1.5 rounded-lg hover:bg-white/[0.06] transition-colors"
            title={`播放模式：${mode}`}
            aria-label="切换播放模式"
          >
            <ModeIcon mode={mode} />
          </button>
          <Volume2 size={16} />
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={e => setVolume(+e.target.value)}
            className="w-24 player-range cursor-pointer"
            aria-label="音量"
          />
        </div>
      </div>
    </div>
  )
}