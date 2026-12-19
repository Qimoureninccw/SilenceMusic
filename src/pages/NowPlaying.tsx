// src/pages/NowPlaying.tsx
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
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
              backgroundImage: `linear-gradient(to right, var(--accent) ${percent}%, rgba(255,255,255,0.65) ${percent}%)`,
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
  const songId = song?.id
  const picUrl = song?.al?.picUrl

  const [lyricData, setLyricData] = useState<{ songId: number; lines: LyricLine[] } | null>(null)
  const [dynamicCoverData, setDynamicCoverData] = useState<{ songId: number; url: string | null } | null>(null)
  const [bgColorData, setBgColorData] = useState<{ picUrl: string; colors: ExtractedColors | null } | null>(null)
  const activeSongId = song?.id
  const lines = useMemo(
    () => activeSongId !== undefined && lyricData?.songId === activeSongId ? lyricData.lines : [],
    [activeSongId, lyricData],
  )
  const dynamicCover = song && dynamicCoverData?.songId === song.id ? dynamicCoverData.url : null
  const bgColors = song?.al?.picUrl && bgColorData?.picUrl === song.al.picUrl
    ? bgColorData.colors
    : null

  const lyricBoxRef = useRef<HTMLDivElement>(null)
  const lineRefs = useRef<(HTMLButtonElement | null)[]>([])
  const scrollRafRef = useRef(0)
  const currentLineRef = useRef(-1)

  const [isManualScrolling, setIsManualScrolling] = useState(false)
  const scrollTimeoutRef = useRef<number | null>(null)

  // 每帧刷新的平滑时间
  const [smoothTime, setSmoothTime] = useState(0)
  useEffect(() => {
    if (!playing) return
    let raf = 0
    const tick = () => {
      setSmoothTime(player.currentTime)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing])

  // 加载歌词
  useEffect(() => {
    if (songId === undefined) return
    let canceled = false
    api.lyric(songId).then(l => {
      if (canceled) return
      setLyricData({ songId, lines: parseLyricFull(l.lrc, l.yrc, l.tlyric, l.romalrc) })
    }).catch(error => {
      if (canceled) return
      console.error('加载歌词失败', error)
      setLyricData({ songId, lines: [] })
    })
    return () => { canceled = true }
  }, [songId])

  // 加载动态封面
  useEffect(() => {
    if (songId === undefined) return
    let canceled = false
    ensureGuestCookie()
      .then(() => api.dynamicCover(songId))
      .then(r => {
        if (canceled) return
        setDynamicCoverData({ songId, url: r.videoUrl })
      })
      .catch(error => {
        if (canceled) return
        console.warn('加载动态封面失败', error)
        setDynamicCoverData({ songId, url: null })
      })
    return () => { canceled = true }
  }, [songId])

  // 提取背景颜色
  useEffect(() => {
    if (!picUrl) return
    let canceled = false
    extractThemeColor(picUrl).then(colors => {
      if (!canceled) setBgColorData({ picUrl, colors })
    }).catch(error => {
      if (!canceled) {
        console.warn('提取封面颜色失败', error)
        setBgColorData({ picUrl, colors: null })
      }
    })
    return () => { canceled = true }
  }, [picUrl])

  // 当前高亮行
  const currentLine = useMemo(
    () => findCurrentLine(lines, currentTime),
    [lines, currentTime],
  )
  useEffect(() => {
    currentLineRef.current = currentLine
  }, [currentLine])

  const scrollToLine = useCallback((index: number) => {
    const el = lineRefs.current[index]
    const box = lyricBoxRef.current
    if (!el || !box || index < 0) return

    cancelAnimationFrame(scrollRafRef.current)
    const target = el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2
    const start = box.scrollTop
    const distance = target - start
    const startTime = performance.now()
    const duration = 650

    const step = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 5)
      box.scrollTop = start + distance * eased
      if (progress < 1) scrollRafRef.current = requestAnimationFrame(step)
    }

    scrollRafRef.current = requestAnimationFrame(step)
  }, [])

  const handleLyricSeek = (time: number) => {
    if (!Number.isFinite(time)) return
    if (scrollTimeoutRef.current) window.clearTimeout(scrollTimeoutRef.current)
    setIsManualScrolling(false)
    seek(Math.max(0, Math.min(time, duration > 0 ? duration : time)))
  }

  // 滚动逻辑（自动居中 + 手动接管）
  useEffect(() => {
    if (currentLine >= 0 && !isManualScrolling) scrollToLine(currentLine)
    return () => cancelAnimationFrame(scrollRafRef.current)
  }, [currentLine, isManualScrolling, scrollToLine])

  // 监听用户滑动（鼠标滚轮 / 手指触摸）
  useEffect(() => {
    const box = lyricBoxRef.current
    if (!box) return

    const handleUserScroll = () => {
      setIsManualScrolling(true)
      if (scrollTimeoutRef.current) window.clearTimeout(scrollTimeoutRef.current)

      scrollTimeoutRef.current = window.setTimeout(() => {
        setIsManualScrolling(false)
        scrollToLine(currentLineRef.current)
      }, 1500)
    }

    // Track intentional input, not programmatic scroll events.
    box.addEventListener('wheel', handleUserScroll, { passive: true })
    box.addEventListener('touchmove', handleUserScroll, { passive: true })

    return () => {
      box.removeEventListener('wheel', handleUserScroll)
      box.removeEventListener('touchmove', handleUserScroll)
      if (scrollTimeoutRef.current) window.clearTimeout(scrollTimeoutRef.current)
      cancelAnimationFrame(scrollRafRef.current)
    }
  }, [scrollToLine])

  // 键盘快捷键
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target
      if (target instanceof HTMLElement && (
        target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)
      )) return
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
      {/* ===== 背景层：更克制的光晕 + 暗角 ===== */}
      <div className="fixed inset-0 bg-neutral-950 pointer-events-none">
        {bgColors ? (
          <div
            className="absolute inset-[-50%] w-[200vw] h-[200vh] animate-flow-bg"
            style={{
              '--bg-speed': `${speed}s`,
              background: `
                radial-gradient(circle at var(--x1) var(--y1), ${bgColors.accent} 0%, transparent 55%),
                radial-gradient(circle at var(--x2) var(--y2), ${bgColors.secondary} 0%, transparent 65%),
                radial-gradient(circle at var(--x1) var(--y2), ${bgColors.accent} 0%, transparent 45%)
              `,
              filter: `blur(${blur}px)`,
              opacity: opacity * 0.85,
              transform: `scale(${scale})`,
            } as CSSProperties}
          />
        ) : cover && (
          <div
            className="absolute inset-0 bg-cover bg-center scale-110"
            style={{ backgroundImage: `url(${cover})`, filter: `blur(${blur}px)`, opacity: 0.28 }}
          />
        )}

        {/* 暗角遮罩 */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.55)_100%)]" />

        {/* 噪点层 */}
        <div
          className="absolute inset-0 opacity-[0.03] mix-blend-overlay"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          }}
        />
      </div>

      {/* 顶部返回 */}
      <button
        onClick={() => navigate(-1)}
        className="absolute top-4 left-4 z-20 p-2 rounded-full hover:bg-white/10 text-white/70 hover:text-white transition-colors"
        title="返回 (Esc)"
        aria-label="返回"
      >
        <ChevronDown size={24} />
      </button>

      {/* 主体 */}
      <div className="relative z-10 h-full flex flex-col md:flex-row items-center justify-center gap-4 md:gap-12 px-4 md:px-8 pt-14 md:pt-16 pb-44 md:pb-40">
        {/* 左：封面 + 信息 */}
        <div className="flex flex-col items-center gap-2 md:gap-6 w-full md:max-w-md shrink-0">
          <div
            className={`relative w-32 h-32 md:w-80 md:h-80 rounded-2xl overflow-hidden shadow-2xl ring-1 ring-white/[0.06] transition-transform duration-700 ${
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
            <div className="text-base md:text-2xl font-bold text-white line-clamp-1 md:line-clamp-2 mb-1 md:mb-2 tracking-tight">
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

                  // 手动滑动时：当前行保持 1，其余 0.75；自动播放时按距离衰减
                  const opacity = active
                    ? 1
                    : isManualScrolling
                      ? 0.75
                      : Math.max(0.15, 1 - absDist * 0.35)
                  const blurPx = isManualScrolling ? 0 : (active ? 0 : Math.min(absDist * 1.5, 3))

                  // 固定字号与行高，保证所有行文字 x 轴起点一致
                  const fontSize = 20
                  const fontWeight = active ? 700 : 400
                  const letterSpacing = active ? '0.02em' : '0'
                  const lineHeight = 1.6
                  const translateY = active ? -2 : 0
                  const scale = active ? 1.08 : 1

                  const transition = `
                    opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1),
                    filter 0.8s cubic-bezier(0.16, 1, 0.3, 1),
                    transform 0.8s cubic-bezier(0.16, 1, 0.3, 1),
                    font-weight 0.8s cubic-bezier(0.16, 1, 0.3, 1),
                    letter-spacing 0.8s cubic-bezier(0.16, 1, 0.3, 1),
                    color 0.8s cubic-bezier(0.16, 1, 0.3, 1),
                    background-color 0.4s ease,
                    border-color 0.4s ease,
                    box-shadow 0.4s ease
                  `

                  // 仅在手动态滑动时，当前行才显示毛玻璃块 + 光晕
                  const highlightClass = active && isManualScrolling
                    ? 'border-white/[0.12] bg-white/[0.07] shadow-[0_0_48px_rgba(var(--accent-rgb),0.18)]'
                    : active
                      ? 'border-transparent bg-transparent'
                      : 'border-transparent hover:border-white/[0.08] hover:bg-white/[0.04]'

                  return (
                    <button
                      type="button"
                      key={i}
                      ref={el => { lineRefs.current[i] = el }}
                      onClick={() => handleLyricSeek(line.time)}
                      aria-current={active ? 'true' : undefined}
                      aria-label={`跳转到 ${fmt(line.time)}：${line.text || '音乐'}`}
                      title={`点击跳转到 ${fmt(line.time)}`}
                      className={`group w-full rounded-2xl border py-3.5 px-4 text-left cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400/70 ${highlightClass}`}
                      style={{
                        opacity,
                        filter: `blur(${blurPx}px)`,
                        transform: `translateY(${translateY}px) scale(${scale})`,
                        transformOrigin: 'left center',
                        fontSize: `${fontSize}px`,
                        fontWeight,
                        letterSpacing,
                        lineHeight,
                        transition,
                        willChange: 'transform, opacity, filter',
                      }}
                    >
                      <div>
                        {line.words && active ? (
                          <WordByWord
                            words={line.words}
                            currentTime={playing ? smoothTime : currentTime}
                            glow
                          />
                        ) : (
                          <span
                            style={{
                              color: active ? (isManualScrolling ? '#ffffff' : 'var(--accent)') : '#e5e5e5',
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
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 底部控制栏：半透明毛玻璃，透出后方光晕 */}
      <div className="absolute bottom-0 left-0 right-0 z-20 border-t border-white/[0.06] bg-neutral-950/35 backdrop-blur-xl backdrop-saturate-150">
        <div className="max-w-4xl mx-auto px-4 md:px-8 py-5 flex flex-col gap-3">
          <div className="flex items-center gap-3 text-xs text-neutral-300">
            <span className="w-10 text-right tabular-nums">{fmt(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || 0}
              value={currentTime}
              onChange={e => seek(+e.target.value)}
              className="flex-1 player-range cursor-pointer"
              aria-label="播放进度"
            />
            <span className="w-10 tabular-nums">{fmt(duration)}</span>
          </div>

          <div className="flex items-center justify-between">
            <button
              onClick={cycleMode}
              className="text-neutral-400 hover:text-white p-2 rounded-lg hover:bg-white/10 transition-colors"
              title={`播放模式：${mode}`}
              aria-label="切换播放模式"
            >
              <ModeIcon mode={mode} />
            </button>

            <div className="flex items-center gap-8">
              <button
                onClick={prev}
                className="text-neutral-300 hover:text-white transition-colors"
                title="上一首"
                aria-label="上一首"
              >
                <SkipBack size={28} />
              </button>
              <button
                onClick={toggle}
                className="w-14 h-14 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform shadow-[0_8px_32px_rgba(0,0,0,0.4)]"
                title={playing ? '暂停' : '播放'}
                aria-label={playing ? '暂停' : '播放'}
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
                aria-label="下一首"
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
                className="w-24 player-range cursor-pointer"
                aria-label="音量"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}