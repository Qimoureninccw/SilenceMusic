// src/pages/TestPlaying.tsx
import { useCallback, useLayoutEffect, useRef, useState, useEffect, useMemo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  ChevronDown, Play, Pause, SkipBack, SkipForward,
} from 'lucide-react'
import { api } from '../api/NeteaseAdapter'
import { getPlayableUrl } from '../api/songUrl'
import { parseLyricFull, findCurrentLine, type LyricWord, type LyricLine } from '../player/lyricParser'
import { extractThemeColor, type ExtractedColors } from '../utils/colorExtract'
import { ensureGuestCookie } from '../api/client'
import type { Song } from '../api/types'

// 默认测试歌曲
const DEFAULT_SONG_ID = 2058263032 // 随便找的一首英文歌，带 YRC 逐字歌词的可以自己换

export default function TestPlaying() {
  const navigate = useNavigate()

  // ================= 状态定义 =================
  const [songInfo, setSongInfo] = useState<Song | null>(null)
  const [lines, setLines] = useState<LyricLine[]>([])
  const [bgColors, setBgColors] = useState<ExtractedColors | null>(null)
  const [dynamicCover, setDynamicCover] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const loadRequestRef = useRef(0)
  const mountedRef = useRef(false)
  const [smoothTime, setSmoothTime] = useState(0)

  const loadSong = useCallback(async (id: number) => {
    const requestId = ++loadRequestRef.current

    try {
      const [details, lyric] = await Promise.all([
        api.songDetail([id]),
        api.lyric(id).catch(error => {
          console.warn('加载歌词失败', error)
          return null
        }),
      ])
      if (!mountedRef.current || requestId !== loadRequestRef.current) return
      const song = details[0]
      if (!song) {
        setLoadError('未能获取歌曲信息，请稍后重试。')
        return
      }

      setLoadError(null)
      setSongInfo(song)
      setLines(lyric ? parseLyricFull(lyric.lrc, lyric.yrc, lyric.tlyric, lyric.romalrc) : [])
      setCurrentTime(0)
      setDuration(0)
      setBgColors(null)
      setDynamicCover(null)
      if (audioRef.current) audioRef.current.currentTime = 0

      if (song.al?.picUrl) {
        extractThemeColor(song.al.picUrl)
          .then(colors => {
            if (mountedRef.current && requestId === loadRequestRef.current) setBgColors(colors)
          })
          .catch(error => console.warn('提取封面颜色失败', error))
      }

      ensureGuestCookie()
        .then(() => api.dynamicCover(id))
        .then(result => {
          if (mountedRef.current && requestId === loadRequestRef.current) setDynamicCover(result.videoUrl)
        })
        .catch(error => console.warn('加载动态封面失败', error))

      const url = await getPlayableUrl(id, 'exhigh')
      if (!mountedRef.current || requestId !== loadRequestRef.current) return
      const audio = audioRef.current
      if (audio) {
        audio.src = url
        audio.play().catch(error => console.info('自动播放不可用，请手动点击播放', error))
      }
    } catch (error) {
      if (!mountedRef.current || requestId !== loadRequestRef.current) return
      console.error('加载失败', error)
      setLoadError('歌曲加载失败，请检查网络后重试。')
    }
  }, [])

  // ================= 初始化 =================
  useEffect(() => {
    const audio = new Audio()
    audioRef.current = audio
    mountedRef.current = true

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime)
      setSmoothTime(audio.currentTime)
    }
    const onDuration = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0)
    const onEnded = () => setIsPlaying(false)
    const onPlay = () => setIsPlaying(true)
    const onPause = () => setIsPlaying(false)
    const onError = () => {
      setIsPlaying(false)
      setLoadError('音频播放失败，请稍后重试。')
    }

    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('seeked', onTimeUpdate)
    audio.addEventListener('durationchange', onDuration)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('error', onError)

    let active = true
    void Promise.resolve().then(() => {
      if (active) void loadSong(DEFAULT_SONG_ID)
    })

    return () => {
      active = false
      mountedRef.current = false
      audio.pause()
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('seeked', onTimeUpdate)
      audio.removeEventListener('durationchange', onDuration)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('error', onError)
      if (audioRef.current === audio) audioRef.current = null
    }
  }, [loadSong])

  // 每帧刷新平滑时间 (用于逐字发光)
  useEffect(() => {
    if (!isPlaying) return
    let raf = 0
    const tick = () => {
      const audio = audioRef.current
      if (audio && !audio.paused) setSmoothTime(audio.currentTime)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [isPlaying])

  // ================= 交互 =================
  const togglePlay = () => {
    if (!audioRef.current) return
    if (isPlaying) {
      audioRef.current.pause()
    } else {
      audioRef.current.play().catch(error => console.error('播放失败', error))
    }
  }

  const handleSeek = (time: number) => {
    const audio = audioRef.current
    if (!audio || !Number.isFinite(time)) return
    const seekTime = Math.max(0, Math.min(time, Number.isFinite(audio.duration) ? audio.duration : time))
    audio.currentTime = seekTime
    setCurrentTime(seekTime)
    setSmoothTime(seekTime)
  }

  const currentLine = useMemo(() => findCurrentLine(lines, currentTime), [lines, currentTime])

  // ================= 渲染 =================
  if (!songInfo) {
    return (
      <div className="fixed inset-0 bg-neutral-950 flex flex-col items-center justify-center gap-4 text-neutral-400">
        <span>{loadError ?? '加载中...'}</span>
        {loadError && (
          <button
            onClick={() => {
              setLoadError(null)
              void loadSong(DEFAULT_SONG_ID)
            }}
            className="rounded-full bg-white/10 px-4 py-2 text-sm text-white transition-colors hover:bg-white/20"
          >
            重试
          </button>
        )}
      </div>
    )
  }

  const cover = songInfo.al?.picUrl ? `${songInfo.al.picUrl}?param=800y800` : ''

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-neutral-950 text-white font-sans">
      {/* ===== 动态流动光晕背景 ===== */}
      <div className="fixed inset-0 bg-neutral-950 pointer-events-none overflow-hidden">
        {bgColors ? (
          <>
            <div
              className="absolute -top-[50%] -left-[50%] w-[200vw] h-[200vh] rounded-full animate-aurora-1 mix-blend-screen"
              style={{
                background: `radial-gradient(circle at center, ${bgColors.accent} 0%, transparent 50%)`,
                filter: 'blur(80px)',
                opacity: 0.5,
                willChange: 'transform',
              }}
            />
            <div
              className="absolute -bottom-[50%] -right-[50%] w-[200vw] h-[200vh] rounded-full animate-aurora-2 mix-blend-screen"
              style={{
                background: `radial-gradient(circle at center, ${bgColors.secondary} 0%, transparent 50%)`,
                filter: 'blur(80px)',
                opacity: 0.4,
                willChange: 'transform',
              }}
            />
          </>
        ) : null}
        <div className="absolute inset-0 bg-neutral-950/40" />
      </div>

      <button
        onClick={() => navigate(-1)}
        className="absolute top-6 left-6 z-20 p-2 rounded-full hover:bg-white/10 text-white/70 hover:text-white transition-colors"
      >
        <ChevronDown size={28} />
      </button>

      <div className="relative z-10 h-full flex flex-col md:flex-row items-center justify-center gap-8 md:gap-16 px-4 md:px-12 pt-14 md:pt-0 pb-40">
        
        {/* 左：封面 + 信息 */}
        <div className="flex flex-col items-center gap-4 w-full max-w-sm shrink-0">
          <div className="relative w-56 h-56 md:w-80 md:h-80 rounded-2xl overflow-hidden shadow-2xl transition-transform duration-700 hover:scale-105">
            {dynamicCover ? (
              <video
                key={dynamicCover}
                src={dynamicCover}
                autoPlay loop muted playsInline
                className="w-full h-full object-cover"
                poster={cover || undefined}
                onError={() => setDynamicCover(null)}
              />
            ) : cover ? (
              <img src={cover} alt={songInfo.name} className="w-full h-full object-cover" />
            ) : null}
          </div>

          <div className="text-center w-full">
            <div className="text-xl md:text-3xl font-bold mb-2 line-clamp-1">{songInfo.name}</div>
            <div className="text-neutral-400 text-sm">
              {songInfo.ar?.map((a, idx) => (
                <span key={idx}>
                  <Link to={`/artist/${a.id}`} replace className="hover:text-white transition-colors">{a.name}</Link>
                  {idx < songInfo.ar.length - 1 && ' / '}
                </span>
              ))}
            </div>
            {loadError && (
              <div role="alert" className="mt-3 flex items-center justify-center gap-3 text-sm text-rose-300">
                <span>{loadError}</span>
                <button
                  onClick={() => {
                    setLoadError(null)
                    void loadSong(DEFAULT_SONG_ID)
                  }}
                  className="rounded-full border border-white/15 px-3 py-1 text-white transition-colors hover:bg-white/10"
                >
                  重试
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 右：弹簧歌词区 */}
        <div className="w-full max-w-xl flex-1 md:h-[28rem] h-[280px] relative overflow-hidden" style={{ touchAction: 'none' }}>
          <SpringLyrics 
            lines={lines}
            currentLine={currentLine}
            onSeek={handleSeek}
            smoothTime={smoothTime}
            containerHeight={400}
          />
        </div>
      </div>

      {/* ===== 底部控制栏 ===== */}
      <div className="absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-black/80 via-black/40 to-transparent backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-4 md:px-8 py-6 flex flex-col gap-3">
          <div className="flex items-center gap-3 text-xs text-neutral-300">
            <span className="w-10 text-right tabular-nums">
              {Math.floor(currentTime / 60)}:{(Math.floor(currentTime % 60)).toString().padStart(2, '0')}
            </span>
            <input
              type="range"
              min={0} max={duration || 0} step={0.1}
              value={currentTime}
              onChange={(e) => handleSeek(Number(e.target.value))}
              className="flex-1 accent-pink-500 cursor-pointer"
            />
            <span className="w-10 tabular-nums">
              {Math.floor(duration / 60)}:{(Math.floor(duration % 60)).toString().padStart(2, '0')}
            </span>
          </div>

          <div className="flex items-center justify-center gap-8 mt-2">
            <button className="text-neutral-400 hover:text-white transition-colors"><SkipBack size={28} /></button>
            <button
              onClick={togglePlay}
              className="w-14 h-14 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform"
            >
              {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
            </button>
            <button className="text-neutral-400 hover:text-white transition-colors"><SkipForward size={28} /></button>
          </div>
        </div>
      </div>
    </div>
  )
}

/** 
 * ==========================================
 * 终极物理弹簧歌词组件
 * ==========================================
 */
function SpringLyrics({
  lines,
  currentLine,
  onSeek,
  smoothTime,
  containerHeight,
}: {
  lines: LyricLine[]
  currentLine: number
  onSeek: (time: number) => void
  smoothTime: number
  containerHeight: number
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [isManualMode, setIsManualMode] = useState(false)
  const dragStartY = useRef(0)
  const wasDragged = useRef(false)

  const stateRef = useRef({
    baseYs: [] as number[],
    pos: [] as number[],
    vel: [] as number[],
    currentOffset: 0,
    targetOffset: 0,
    isManual: false,
    maxScrollY: 0,
    minScrollY: 0,
    init: false,
    rafId: 0,
    resetTimer: null as number | null,
    scale: [] as number[],
    targetScale: [] as number[],
    scaleVel: [] as number[],
  })

  const BASE_LINE_HEIGHT = 65
  const ACTIVE_EXTRA_HEIGHT = 30
  const STIFFNESS = 0.12
  const DAMPING = 0.75
  const SCALE_STIFFNESS = 0.15
  const SCALE_DAMPING = 0.7

  const calculateTargets = useCallback((instant = false) => {
    const state = stateRef.current
    if (!containerHeight) return

    if (lines.length === 0) {
      state.init = false
      state.baseYs = []
      state.pos = []
      state.vel = []
      state.scale = []
      state.scaleVel = []
      state.targetScale = []
      state.currentOffset = 0
      state.targetOffset = 0
      return
    }

    const activeIndex = currentLine >= 0 && currentLine < lines.length ? currentLine : 0
    let currentY = 0
    const newBaseYs: number[] = []

    for (let i = 0; i < lines.length; i++) {
      newBaseYs[i] = currentY
      currentY += i === activeIndex && currentLine >= 0
        ? BASE_LINE_HEIGHT + ACTIVE_EXTRA_HEIGHT
        : BASE_LINE_HEIGHT
    }
    state.baseYs = newBaseYs

    const containerHalfHeight = containerHeight / 2
    const activeLineHeight = currentLine >= 0 ? BASE_LINE_HEIGHT + ACTIVE_EXTRA_HEIGHT : BASE_LINE_HEIGHT
    const activeLineCenter = newBaseYs[activeIndex] + activeLineHeight / 2
    state.targetOffset = containerHalfHeight - activeLineCenter

    const firstLineCenter = BASE_LINE_HEIGHT / 2
    const lastLineCenter = currentY - BASE_LINE_HEIGHT / 2
    state.maxScrollY = containerHalfHeight - firstLineCenter + 100
    state.minScrollY = containerHalfHeight - lastLineCenter - 100

    if (instant || !state.init) {
      state.currentOffset = state.targetOffset
      state.pos = newBaseYs.map(y => y + state.currentOffset)
      state.vel = new Array(lines.length).fill(0)
      state.scale = lines.map((_, i) => (i === currentLine ? 1.05 : 1))
      state.scaleVel = new Array(lines.length).fill(0)
      state.targetScale = lines.map((_, i) => (i === currentLine ? 1.05 : 1))
      state.init = true
    } else {
      state.targetScale = lines.map((_, i) => (i === currentLine ? 1.05 : 1))
    }
  }, [containerHeight, currentLine, lines])

  const calculateTargetsRef = useRef(calculateTargets)
  useLayoutEffect(() => {
    calculateTargetsRef.current = calculateTargets
  }, [calculateTargets])

  useLayoutEffect(() => {
    const isFirst = !stateRef.current.init || stateRef.current.baseYs.length !== lines.length
    calculateTargets(isFirst)
  }, [calculateTargets, currentLine, lines, containerHeight])

  useEffect(() => {
    const state = stateRef.current

    const tick = () => {
      if (state.init) {
        if (!state.isManual) {
          const diff = state.targetOffset - state.currentOffset
          state.currentOffset += diff * STIFFNESS
        } else {
          if (state.currentOffset > state.maxScrollY) {
            state.currentOffset += (state.maxScrollY - state.currentOffset) * 0.15
          } else if (state.currentOffset < state.minScrollY) {
            state.currentOffset += (state.minScrollY - state.currentOffset) * 0.15
          }
        }

        for (let i = 0; i < state.baseYs.length; i++) {
          const el = itemRefs.current[i]
          if (!el) continue

          const targetPos = state.baseYs[i] + state.currentOffset
          
          if (!state.isManual) {
            const diffY = targetPos - state.pos[i]
            state.vel[i] += diffY * STIFFNESS
            state.vel[i] *= DAMPING
            state.pos[i] += state.vel[i]

            const diffScale = state.targetScale[i] - state.scale[i]
            state.scaleVel[i] += diffScale * SCALE_STIFFNESS
            state.scaleVel[i] *= SCALE_DAMPING
            state.scale[i] += state.scaleVel[i]
          } else {
            state.pos[i] = targetPos
            state.scale[i] += (state.targetScale[i] - state.scale[i]) * 0.2
          }

          el.style.transform = `translate3d(0, ${state.pos[i]}px, 0) scale(${state.scale[i]})`
        }
      }
      state.rafId = requestAnimationFrame(tick)
    }

    state.rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(state.rafId)
  }, [])

  useEffect(() => {
    const box = containerRef.current
    if (!box) return
    const state = stateRef.current
    let isDragging = false
    let lastY = 0

    const triggerManualMode = () => {
      if (!state.isManual) setIsManualMode(true)
      state.isManual = true
      if (state.resetTimer) window.clearTimeout(state.resetTimer)
      state.resetTimer = window.setTimeout(() => {
        state.isManual = false
        setIsManualMode(false)
        calculateTargetsRef.current()
      }, 1500)
    }

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      triggerManualMode()
      state.currentOffset -= e.deltaY * 0.6
    }

    const onStart = (e: PointerEvent) => {
      isDragging = true
      wasDragged.current = false
      lastY = e.clientY
      dragStartY.current = e.clientY
    }

    const onMove = (e: PointerEvent) => {
      if (!isDragging) return
      const currentY = e.clientY
      if (!wasDragged.current && Math.abs(currentY - dragStartY.current) < 8) return
      wasDragged.current = true
      triggerManualMode()
      if (e.cancelable) e.preventDefault()
      state.currentOffset += (currentY - lastY)
      lastY = currentY
    }

    const onEnd = () => {
      isDragging = false
      if (wasDragged.current) window.setTimeout(() => { wasDragged.current = false }, 0)
    }

    box.addEventListener('wheel', onWheel, { passive: false })
    box.addEventListener('pointerdown', onStart)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onEnd)
    window.addEventListener('pointercancel', onEnd)

    return () => {
      box.removeEventListener('wheel', onWheel)
      box.removeEventListener('pointerdown', onStart)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onEnd)
      window.removeEventListener('pointercancel', onEnd)
      if (state.resetTimer) window.clearTimeout(state.resetTimer)
    }
  }, [])

  const handleLineClick = (index: number) => {
    if (wasDragged.current) {
      wasDragged.current = false
      return
    }
    const state = stateRef.current
    state.isManual = false
    if (state.resetTimer) window.clearTimeout(state.resetTimer)
    setIsManualMode(false)
    onSeek(lines[index].time)
  }

  return (
    <div 
      ref={containerRef} 
      className="absolute inset-0 overflow-hidden select-none"
      role="region"
      aria-label="歌词"
    >
      {lines.length === 0 ? (
        <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-white/45">
          暂无歌词
        </div>
      ) : lines.map((line, i) => {
        const active = i === currentLine
        const distance = Math.abs(i - currentLine)
        
        const opacity = isManualMode ? 0.8 : (active ? 1 : Math.max(0.1, 1 - distance * 0.35))
        const blurPx = isManualMode ? 0 : (active ? 0 : Math.min(distance * 1.2, 4))

        const isHighlighting = active && !isManualMode

        return (
          <button
            type="button"
            key={i}
            ref={el => {
              itemRefs.current[i] = el
            }}
            onClick={() => handleLineClick(i)}
            aria-current={active ? 'true' : undefined}
            aria-label={`跳转到 ${Math.floor(line.time / 60)}:${Math.floor(line.time % 60).toString().padStart(2, '0')}：${line.text || '音乐'}`}
            title="点击跳转到这句歌词"
            className={`absolute left-0 right-0 top-0 rounded-xl border border-transparent px-6 py-3 text-left cursor-pointer origin-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 ${
              active
                ? 'border-white/10 bg-white/[0.08] shadow-[0_0_32px_rgba(236,72,153,0.12)]'
                : 'hover:border-white/10 hover:bg-white/[0.04]'
            }`}
            style={{
              opacity,
              filter: `blur(${blurPx}px)`,
              transition: 'opacity 0.4s ease, filter 0.4s ease',
              willChange: 'transform',
            }}
          >
            <div
              className={`transition-colors duration-500 text-center md:text-left ${
                active 
                  ? (isManualMode ? 'text-white' : 'text-pink-500') + ' text-[22px] font-bold' 
                  : 'text-neutral-300 text-base'
              }`}
            >
              {line.words && isHighlighting ? (
                <WordByWord words={line.words} currentTime={smoothTime} glow />
              ) : (
                <span>{line.text || '♪'}</span>
              )}
            </div>
            
            {line.trans && (
              <div
                className={`text-sm mt-1 transition-colors duration-500 text-center md:text-left ${
                  active ? (isManualMode ? 'text-white/80' : 'text-pink-400/80') : 'text-neutral-500'
                }`}
              >
                {line.trans}
              </div>
            )}
          </button>
        )
      })}
    </div>
  )
}

/** 逐字染色 */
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
              backgroundImage: `linear-gradient(to right, var(--accent, #ec4899) ${percent}%, #d4d4d4 ${percent}%)`,
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
              WebkitTextFillColor: 'transparent',
              filter: glowStrength > 0
                ? `drop-shadow(0 0 ${5 * glowStrength}px rgba(236,72,153,${glowStrength}))`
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