// src/pages/NowPlaying.tsx
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  ChevronDown, Play, Pause, SkipBack, SkipForward,
  Repeat, Repeat1, Shuffle, Volume2, ListMusic,
} from 'lucide-react'
import { usePlayerStore, type PlayMode } from '../store/playerStore'
import { useBgStore } from '../store/bgStore'
import { player } from '../player/engine'
import { api } from '../api/NeteaseAdapter'
import { ensureGuestCookie } from '../api/client'
import { extractThemeColor, type ExtractedColors } from '../utils/colorExtract'
import {
  parseLyricFull,
  findCurrentLine,
  type LyricLine,
  type LyricWord,
} from '../player/lyricParser'
import type { Song } from '../api/types'

function fmt(t: number) {
  if (!t || !isFinite(t)) return '00:00'
  const m = Math.floor(t / 60)
  const s = Math.floor(t % 60)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function ModeIcon({ mode }: { mode: PlayMode }) {
  if (mode === 'shuffle') return <Shuffle size={18} />
  if (mode === 'repeat') return <Repeat size={18} />
  if (mode === 'repeatOne') return <Repeat1 size={18} />
  return <ListMusic size={18} />
}

/** 逐字染色组件 —— 单层渐变 + 已唱部分呼吸光晕 */
function WordByWord({
  words,
  currentTime,
  glow = true,
}: {
  words: LyricWord[]
  currentTime: number
  glow?: boolean
}) {
  return (
    <>
      {words.map((w, i) => {
        let p = 0
        if (currentTime >= w.time + w.duration) p = 1
        else if (currentTime > w.time) p = (currentTime - w.time) / w.duration

        const percent = (p * 100).toFixed(2)

        const glowStrength = glow && p > 0.15
          ? Math.min((p - 0.15) / 0.85, 1) * (0.6 + Math.sin(p * Math.PI * 4) * 0.2)
          : 0

        return (
          <span
            key={i}
            style={{
              backgroundImage: `linear-gradient(to right, var(--accent) ${percent}%, #d4d4d4 ${percent}%)`,
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
              WebkitTextFillColor: 'transparent',
              filter: glowStrength > 0
                ? `drop-shadow(0 0 ${5 * glowStrength}px rgba(var(--accent-rgb), ${glowStrength}))`
                : 'none',
            }}
          >
            {w.text}
          </span>
        )
      })}
    </>
  )
}

export default function NowPlaying() {
  const navigate = useNavigate()
  const {
    queue, currentIndex, playing, currentTime, duration, mode, volume,
    toggle, next, prev, seek, setVolume, setMode,
  } = usePlayerStore()
  
  // 获取光影设置
  const { speed, blur, opacity, scale } = useBgStore()

  const song: Song | undefined = currentIndex >= 0 ? queue[currentIndex] : undefined

  const [lines, setLines] = useState<LyricLine[]>([])
  const [dynamicCover, setDynamicCover] = useState<string | null>(null)
  const [bgColors, setBgColors] = useState<ExtractedColors | null>(null)
  
  const lyricBoxRef = useRef<HTMLDivElement>(null)
  const lineRefs = useRef<(HTMLDivElement | null)[]>([])

  // 每帧刷新的平滑时间
  const [smoothTime, setSmoothTime] = useState(0)
  useEffect(() => {
    let raf = 0
    const tick = () => {
      setSmoothTime(player.currentTime)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  // 加载歌词
  useEffect(() => {
    if (!song) { setLines([]); return }
    let canceled = false
    api.lyric(song.id).then(l => {
      if (canceled) return
      setLines(parseLyricFull(l.lrc, l.yrc, l.tlyric, l.romalrc))
    }).catch(() => setLines([]))
    return () => { canceled = true }
  }, [song?.id])

  // 加载动态封面
  useEffect(() => {
    if (!song) { setDynamicCover(null); return }
    let canceled = false
    ensureGuestCookie()
      .then(() => api.dynamicCover(song.id))
      .then(r => {
        if (canceled) return
        setDynamicCover(r.videoUrl ?? null)
      })
      .catch(() => { if (!canceled) setDynamicCover(null) })
    return () => { canceled = true }
  }, [song?.id])

  // 提取背景颜色
  useEffect(() => {
    if (!song?.al?.picUrl) { setBgColors(null); return }
    let canceled = false
    extractThemeColor(song.al.picUrl).then(c => {
      if (!canceled) setBgColors(c)
    })
    return () => { canceled = true }
  }, [song?.al?.picUrl])

  // 当前高亮行
  const currentLine = useMemo(
    () => findCurrentLine(lines, currentTime),
    [lines, currentTime],
  )

  // 滚动逻辑
  useEffect(() => {
    if (currentLine < 0) return
    const el = lineRefs.current[currentLine]
    const box = lyricBoxRef.current
    if (!el || !box) return

    const target = el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2
    const start = box.scrollTop
    const distance = target - start
    const duration = 800
    const startTime = performance.now()

    let raf = 0
    const ease = (t: number) => 1 - Math.pow(1 - t, 5)

    const step = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      box.scrollTop = start + distance * ease(progress)
      if (progress < 1) raf = requestAnimationFrame(step)
    }

    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [currentLine])

  // 键盘快捷键
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      if (e.code === 'Space') { e.preventDefault(); toggle() }
      else if (e.code === 'ArrowRight') seek(Math.min(currentTime + 5, duration))
      else if (e.code === 'ArrowLeft') seek(Math.max(currentTime - 5, 0))
      else if (e.code === 'Escape') navigate(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggle, seek, currentTime, duration, navigate])

  const cycleMode = () => {
    const order: PlayMode[] = ['order', 'repeat', 'repeatOne', 'shuffle']
    const i = order.indexOf(mode)
    setMode(order[(i + 1) % order.length])
  }

  if (!song) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center text-neutral-500 gap-4 bg-neutral-900">
        <div>暂无播放</div>
        <button
          onClick={() => navigate(-1)}
          className="px-4 py-2 bg-neutral-800 rounded-full text-sm hover:bg-neutral-700"
        >
          返回
        </button>
      </div>
    )
  }

  const cover = song.al?.picUrl ? `${song.al.picUrl}?param=800y800` : ''

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-neutral-950">
      {/* ===== 动态流动光晕背景 ===== */}
      <div className="fixed inset-0 bg-neutral-950 pointer-events-none">
        {bgColors ? (
          <div
            className="absolute inset-[-50%] w-[200vw] h-[200vh] animate-flow-bg"
            style={{
              ['--bg-speed' as any]: `${speed}s`,
              background: `
                radial-gradient(circle at var(--x1) var(--y1), ${bgColors.accent} 0%, transparent 50%),
                radial-gradient(circle at var(--x2) var(--y2), ${bgColors.secondary} 0%, transparent 60%),
                radial-gradient(circle at var(--x1) var(--y2), ${bgColors.accent} 0%, transparent 40%)
              `,
              filter: `blur(${blur}px)`,
              opacity: opacity,
              transform: `scale(${scale})`,
            }}
          />
        ) : (
          cover && (
            <div
              className="absolute inset-0 bg-cover bg-center scale-110"
              style={{ backgroundImage: `url(${cover})`, filter: `blur(${blur}px)`, opacity: 0.3 }}
            />
          )
        )}

        {/* 压暗遮罩，保证文字清晰 */}
        <div className="absolute inset-0 bg-neutral-950/40" />
        
        {/* 噪点层 */}
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none mix-blend-overlay"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          }}
        />
      </div>
      {/* ======================= */}
      {/* 顶部返回 */}
      <button
        onClick={() => navigate(-1)}
        className="absolute top-4 left-4 z-20 p-2 rounded-full hover:bg-white/10 text-white/70 hover:text-white"
        title="返回 (Esc)"
      >
        <ChevronDown size={24} />
      </button>

      {/* 主体 */}
      <div className="relative z-10 h-full flex flex-col md:flex-row items-center justify-center gap-4 md:gap-12 px-4 md:px-8 pt-14 md:pt-16 pb-44 md:pb-40">
        {/* 左：封面 + 信息 */}
        <div className="flex flex-col items-center gap-2 md:gap-6 w-full md:max-w-md shrink-0">
          <div
            className={`relative w-32 h-32 md:w-80 md:h-80 rounded-2xl overflow-hidden shadow-2xl transition-transform duration-700 ${
              playing ? '' : 'scale-95'
            }`}
          >
            {dynamicCover ? (
              <video
                src={dynamicCover}
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
                poster={cover || undefined}
              />
            ) : cover ? (
              <img src={cover} alt={song.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-neutral-800 text-neutral-600">
                无封面
              </div>
            )}
          </div>

          <div className="text-center">
            <div className="text-base md:text-2xl font-bold text-white line-clamp-1 md:line-clamp-2 mb-1 md:mb-2">
              {song.name}
            </div>

            {/* 歌手可点击 */}
            <div className="text-xs md:text-sm text-neutral-300 truncate max-w-[80vw] md:max-w-none">
              {song.ar?.map((a, idx) => (
                <span key={`${a.id}-${idx}`}>
                  <Link
                    to={`/artist/${a.id}`}
                    replace
                    className="hover:text-white hover:underline transition-colors"
                  >
                    {a.name}
                  </Link>
                  {idx < song.ar.length - 1 && ' / '}
                </span>
              )) ?? ''}
            </div>

            {/* 专辑可点击 */}
            {song.al?.id && (
              <div className="text-neutral-400 text-xs mt-1">
                专辑：
                <Link
                  to={`/album/${song.al.id}`}
                  replace
                  className="hover:text-white hover:underline transition-colors"
                >
                  {song.al.name}
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* 右：歌词 */}
        <div className="w-full max-w-xl flex-1 md:flex-none md:h-[28rem] relative min-h-0">
          <div
            ref={lyricBoxRef}
            className="h-full overflow-y-auto no-scrollbar text-center md:text-left px-6"
          >
            {lines.length === 0 ? (
              <div className="h-full flex items-center justify-center text-neutral-400 text-sm">
                暂无歌词
              </div>
            ) : (
              <div className="py-[40%] md:py-[45%]">
                {lines.map((line, i) => {
                  const active = i === currentLine
                  const distance = i - currentLine
                  const absDist = Math.abs(distance)

                  const opacity = active ? 1 : Math.max(0.15, 1 - absDist * 0.35)
                  const blurPx = active ? 0 : Math.min(absDist * 1.5, 3)
                  const scale = active ? 1.08 : Math.max(0.92, 1 - absDist * 0.04)
                  const fontSize = active ? 22 : Math.max(15, 22 - absDist * 2)
                  const fontWeight = active ? 700 : 400
                  const letterSpacing = active ? '0.03em' : '0'
                  const translateY = active ? -4 : 0
                  const lineHeight = active ? 1.6 : 1.4

                  const transition = `
                    opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1),
                    filter 0.8s cubic-bezier(0.16, 1, 0.3, 1),
                    transform 0.8s cubic-bezier(0.16, 1, 0.3, 1),
                    font-size 0.8s cubic-bezier(0.16, 1, 0.3, 1),
                    font-weight 0.8s cubic-bezier(0.16, 1, 0.3, 1),
                    letter-spacing 0.8s cubic-bezier(0.16, 1, 0.3, 1),
                    color 0.8s cubic-bezier(0.16, 1, 0.3, 1)
                  `

                  return (
                    <div
                      key={i}
                      ref={el => { lineRefs.current[i] = el }}
                      onClick={() => seek(line.time)}
                      className="py-3 cursor-pointer origin-center md:origin-left"
                      style={{
                        opacity,
                        filter: `blur(${blurPx}px)`,
                        transform: `translateY(${translateY}px) scale(${scale})`,
                        fontSize: `${fontSize}px`,
                        fontWeight,
                        letterSpacing,
                        lineHeight,
                        transition,
                        willChange: 'transform, opacity, filter, font-size',
                      }}
                    >
                      <div>
                        {line.words && active ? (
                          <WordByWord
                            words={line.words}
                            currentTime={smoothTime}
                            glow
                          />
                        ) : (
                          <span
                            style={{
                              color: active ? 'var(--accent)' : '#e5e5e5',
                              transition,
                            }}
                          >
                            {line.text || '♪'}
                          </span>
                        )}
                      </div>

                      {line.trans && (
                        <div
                          style={{
                            fontSize: '14px',
                            marginTop: '4px',
                            color: active ? 'var(--accent)' : '#a3a3a3',
                            opacity: active ? 0.9 : 0.7,
                            transition,
                          }}
                        >
                          {line.trans}
                        </div>
                      )}

                      {line.roma && !line.trans && (
                        <div
                          style={{
                            fontSize: '14px',
                            marginTop: '4px',
                            color: '#a3a3a3',
                          }}
                        >
                          {line.roma}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 底部控制栏 */}
      <div className="absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-black/80 via-black/40 to-transparent backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-4 md:px-8 py-6 flex flex-col gap-3">
          <div className="flex items-center gap-3 text-xs text-neutral-300">
            <span className="w-10 text-right tabular-nums">{fmt(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || 0}
              value={currentTime}
              onChange={e => seek(+e.target.value)}
              className="flex-1 accent-pink-500 cursor-pointer"
            />
            <span className="w-10 tabular-nums">{fmt(duration)}</span>
          </div>

          <div className="flex items-center justify-between">
            <button
              onClick={cycleMode}
              className="text-neutral-400 hover:text-white p-2 rounded hover:bg-white/10 transition-colors"
              title={`播放模式：${mode}`}
            >
              <ModeIcon mode={mode} />
            </button>

            <div className="flex items-center gap-8">
              <button
                onClick={prev}
                className="text-neutral-300 hover:text-white transition-colors"
                title="上一首"
              >
                <SkipBack size={28} />
              </button>
              <button
                onClick={toggle}
                className="w-14 h-14 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform"
                title={playing ? '暂停' : '播放'}
              >
                {playing
                  ? <Pause size={24} fill="currentColor" />
                  : <Play size={24} fill="currentColor" className="ml-1" />
                }
              </button>
              <button
                onClick={next}
                className="text-neutral-300 hover:text-white transition-colors"
                title="下一首"
              >
                <SkipForward size={28} />
              </button>
            </div>

            <div className="flex items-center gap-2 text-neutral-400">
              <Volume2 size={18} />
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={e => setVolume(+e.target.value)}
                className="w-24 accent-pink-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}