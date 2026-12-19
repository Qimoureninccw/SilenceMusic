// src/pages/Test.tsx
import React, { useLayoutEffect, useRef, useState, useEffect } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

// 模拟数据：带上翻译
const lyricsData = [
  { text: "I keep saying no", trans: "我一直拒绝承认" },
  { text: "This can't be the way it was supposed to be", trans: "这不该是我们的结局" },
  { text: "I keep saying no", trans: "我一直拒绝承认" },
  { text: "There's gotta be a way to get you close to me", trans: "一定有办法能让你靠近我" },
  { text: "Now I know you gotta", trans: "现在我知道你必须" },
  { text: "Speak up if you want somebody", trans: "如果你渴望某人，就大声说出来" },
  { text: "Can't let them get off, oh no", trans: "不能让他们就这样离开，噢不" },
  { text: "You don't wanna end up sorry", trans: "你不想最终抱憾终身" },
  { text: "The way that I'm feeling everyday", trans: "就像我每一天的感受一样" },
  { text: "(Don't you know)", trans: "（你难道不知道吗）" },
  { text: "No no no no", trans: "不不不不" },
  { text: "There's no home for the broken heart", trans: "破碎的心无处安放" },
]

export default function Test() {
  const navigate = useNavigate()
  const containerRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])
  const [currentLine, setCurrentLine] = useState(2)
  const [containerHeight, setContainerHeight] = useState(0)
  const [isManualMode, setIsManualMode] = useState(false)

  // 👇 用 Ref 存鼠标/手指按下的坐标，避免闭包问题
  const dragStartY = useRef(0)

  // 物理引擎状态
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
  })

  const BASE_LINE_HEIGHT = 65
  const ACTIVE_EXTRA_HEIGHT = 30
  const STIFFNESS = 0.1
  const DAMPING = 0.78

  useLayoutEffect(() => {
    if (containerRef.current) {
      setContainerHeight(containerRef.current.clientHeight)
    }
    const handleResize = () => {
      if (containerRef.current) setContainerHeight(containerRef.current.clientHeight)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const calculateTargets = (instant = false) => {
    const state = stateRef.current
    if (!containerHeight) return

    let currentY = 0
    const newBaseYs: number[] = []

    for (let i = 0; i < lyricsData.length; i++) {
      newBaseYs[i] = currentY
      currentY += i === currentLine ? (BASE_LINE_HEIGHT + ACTIVE_EXTRA_HEIGHT) : BASE_LINE_HEIGHT
    }
    state.baseYs = newBaseYs

    const containerHalfHeight = containerHeight / 2
    const activeLineCenter = newBaseYs[currentLine] + (BASE_LINE_HEIGHT + ACTIVE_EXTRA_HEIGHT) / 2
    state.targetOffset = containerHalfHeight - activeLineCenter

    const firstLineCenter = BASE_LINE_HEIGHT / 2
    const lastLineCenter = currentY - BASE_LINE_HEIGHT / 2
    state.maxScrollY = containerHalfHeight - firstLineCenter + 100
    state.minScrollY = containerHalfHeight - lastLineCenter - 100

    if (instant || !state.init) {
      state.currentOffset = state.targetOffset
      state.pos = newBaseYs.map(y => y + state.currentOffset)
      state.vel = new Array(lyricsData.length).fill(0)
      state.init = true
    }
  }

  useLayoutEffect(() => {
    const isFirst = !stateRef.current.init
    calculateTargets(isFirst)
  }, [currentLine, containerHeight])

  // 物理主循环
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

        for (let i = 0; i < lyricsData.length; i++) {
          const el = itemRefs.current[i]
          if (!el) continue

          const targetPos = state.baseYs[i] + state.currentOffset
          
          if (!state.isManual) {
            const diffY = targetPos - state.pos[i]
            state.vel[i] += diffY * STIFFNESS
            state.vel[i] *= DAMPING
            state.pos[i] += state.vel[i]
          } else {
            state.pos[i] = targetPos
          }

          el.style.transform = `translate3d(0, ${state.pos[i]}px, 0)`
        }
      }
      state.rafId = requestAnimationFrame(tick)
    }

    state.rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(state.rafId)
  }, [])

  // 手势事件
  useEffect(() => {
    const box = containerRef.current
    if (!box) return
    const state = stateRef.current
    let isDragging = false
    let lastY = 0

    const triggerManualMode = () => {
      state.isManual = true
      setIsManualMode(true)
      if (state.resetTimer) window.clearTimeout(state.resetTimer)
      state.resetTimer = window.setTimeout(() => {
        state.isManual = false
        setIsManualMode(false)
        calculateTargets()
      }, 1000)
    }

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      triggerManualMode()
      state.currentOffset -= e.deltaY * 0.5
    }

    const onStart = (e: MouseEvent | TouchEvent) => {
      isDragging = true
      const y = 'touches' in e ? e.touches[0].clientY : e.clientY
      lastY = y
      dragStartY.current = y // 👈 记录全局按下的起始位置
      triggerManualMode()
    }

    const onMove = (e: MouseEvent | TouchEvent) => {
      if (!isDragging) return
      if (e.cancelable) e.preventDefault()
      const currentY = 'touches' in e ? e.touches[0].clientY : e.clientY
      state.currentOffset += (currentY - lastY)
      lastY = currentY
    }

    const onEnd = () => { isDragging = false }

    box.addEventListener('wheel', onWheel, { passive: false })
    box.addEventListener('mousedown', onStart)
    box.addEventListener('touchstart', onStart, { passive: false })
    window.addEventListener('mousemove', onMove)
    window.addEventListener('touchmove', onMove, { passive: false })
    window.addEventListener('mouseup', onEnd)
    window.addEventListener('touchend', onEnd)

    return () => {
      box.removeEventListener('wheel', onWheel)
      box.removeEventListener('mousedown', onStart)
      box.removeEventListener('touchstart', onStart)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('mouseup', onEnd)
      window.removeEventListener('touchend', onEnd)
      if (state.resetTimer) window.clearTimeout(state.resetTimer)
    }
  }, [])

  const handleLineClick = (index: number, e: React.MouseEvent | React.TouchEvent) => {
    // 判断是否是拖拽：获取抬起时的Y坐标与按下的距离
    const endY = 'changedTouches' in e ? e.changedTouches[0].clientY : e.clientY
    // 如果滑动了超过 10px，说明是拖拽，不触发跳转
    if (Math.abs(dragStartY.current - endY) > 10) return
    
    // 如果当前还在手动滑动模式，也不触发
    if (isManualMode) return

    setCurrentLine(index)
    console.log('点击了第', index, '行')
  }

  return (
    <div className="fixed inset-0 bg-neutral-900 flex flex-col items-center justify-center text-white">
      <button 
        onClick={() => navigate(-1)} 
        className="absolute top-4 left-4 p-2 bg-neutral-800 rounded-full hover:bg-neutral-700"
      >
        <ArrowLeft size={20} />
      </button>

      <div className="mb-8 flex gap-4">
        <button onClick={() => setCurrentLine(Math.max(0, currentLine - 1))} className="px-4 py-2 bg-neutral-800 rounded">上一行</button>
        <button onClick={() => setCurrentLine(Math.min(lyricsData.length - 1, currentLine + 1))} className="px-4 py-2 bg-pink-600 rounded">下一行</button>
      </div>

      {/* 歌词容器 */}
      <div 
        ref={containerRef} 
        className="w-full max-w-lg h-[400px] relative overflow-hidden"
        style={{ touchAction: 'none' }}
      >
        {lyricsData.map((line, i) => {
          const active = i === currentLine
          const distance = Math.abs(i - currentLine)
          
          const opacity = isManualMode ? 0.8 : (active ? 1 : Math.max(0.15, 1 - distance * 0.35))
          const blurPx = isManualMode ? 0 : (active ? 0 : Math.min(distance * 1.5, 3))

          return (
            <div
              key={i}
              ref={el => { itemRefs.current[i] = el }}
              className="absolute left-0 right-0 top-0 py-3 text-center cursor-pointer"
              style={{
                opacity,
                filter: `blur(${blurPx}px)`,
                transition: 'opacity 0.4s ease, filter 0.4s ease',
                willChange: 'transform',
              }}
              onClick={(e) => handleLineClick(i, e)}
            >
              <div
                className={`transition-colors duration-500 ${
                  active 
                    ? (isManualMode ? 'text-white' : 'text-pink-500') + ' text-[22px] font-bold' 
                    : 'text-neutral-300 text-[18px]'
                }`}
              >
                {line.text}
              </div>
              {/* 翻译小字 */}
              {line.trans && (
                <div
                  className={`text-sm mt-1 transition-colors duration-500 ${
                    active 
                      ? (isManualMode ? 'text-white/80' : 'text-pink-400/80') 
                      : 'text-neutral-500'
                  }`}
                >
                  {line.trans}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}