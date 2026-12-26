// src/store/playerStore.ts
import { create } from 'zustand'
import { player } from '../player/engine'
import { prefetchUrl } from '../api/songUrl'
import type { Quality, Song } from '../api/types'

export type PlayMode = 'order' | 'repeat' | 'repeatOne' | 'shuffle'

interface PlayerState {
  queue: Song[]
  currentIndex: number
  playing: boolean
  currentTime: number
  duration: number
  loading: boolean
  volume: number
  mode: PlayMode
  quality: Quality
  sourceId: number | null

  playAll: (songs: Song[], startIndex?: number, sourceId?: number | null) => void
  playSong: (song: Song, sourceId?: number | null) => void
  playNext: (song: Song) => void
  next: () => void
  prev: () => void
  toggle: () => void
  seek: (t: number) => void
  setVolume: (v: number) => void
  setMode: (m: PlayMode) => void
  setQuality: (q: Quality) => void
  clear: () => void
}

/* ============ 持久化：队列/设置 ============ */
const PERSIST_KEY = 'playerState'
const MAX_PERSIST_QUEUE = 30

interface PersistedShape {
  queue?: Song[]
  currentIndex?: number
  mode?: PlayMode
  quality?: Quality
  volume?: number
}

function loadPersist(): PersistedShape | null {
  try {
    const raw = localStorage.getItem(PERSIST_KEY)
    if (!raw) return null
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object') return null
    return data
  } catch {
    return null
  }
}

function savePersist(s: Partial<PlayerState>) {
  try {
    const queue = Array.isArray(s.queue) ? s.queue.slice(0, MAX_PERSIST_QUEUE) : []
    const keep: PersistedShape = {
      queue,
      currentIndex: s.currentIndex ?? -1,
      mode: s.mode ?? 'order',
      quality: s.quality ?? 'exhigh',
      volume: s.volume ?? 0.8,
    }
    localStorage.setItem(PERSIST_KEY, JSON.stringify(keep))
  } catch (err) {
    console.warn('[playerStore] 持久化失败，降级为仅保存基础设置', err)
    try {
      const minimal: PersistedShape = {
        queue: [],
        currentIndex: -1,
        mode: s.mode ?? 'order',
        quality: s.quality ?? 'exhigh',
        volume: s.volume ?? 0.8,
      }
      localStorage.setItem(PERSIST_KEY, JSON.stringify(minimal))
    } catch {}
  }
}

/* ============ 进度：仅当前一首，每次先删旧 ============ */
const PROGRESS_KEY = 'playerProgress'

interface ProgressShape {
  songId: number
  time: number
}

function loadProgress(): ProgressShape | null {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY)
    if (!raw) return null
    const data = JSON.parse(raw)
    if (!data || typeof data.songId !== 'number' || typeof data.time !== 'number') return null
    return data
  } catch {
    return null
  }
}

function saveProgress(songId: number, time: number) {
  try {
    localStorage.removeItem(PROGRESS_KEY)
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ songId, time }))
  } catch (err) {
    console.warn('[playerStore] 进度保存失败', err)
  }
}

function clearProgress() {
  try { localStorage.removeItem(PROGRESS_KEY) } catch {}
}

const persisted = loadPersist()

export const usePlayerStore = create<PlayerState>((set, get) => {
  // 引擎回调
  player.onEnded = () => get().next()
  player.onError = (msg) => {
    console.warn('[player]', msg)
    setTimeout(() => get().next(), 800)
  }

  let lastSavedSec = -1
  player.subscribe(snap => {
    set({
      playing: snap.playing,
      currentTime: snap.currentTime,
      duration: snap.duration,
      loading: snap.loading,
    })
    if (snap.playing) {
      const { queue, currentIndex } = get()
      const song = currentIndex >= 0 ? queue[currentIndex] : null
      if (!song) return
      const sec = Math.floor(snap.currentTime)
      if (sec !== lastSavedSec && sec % 3 === 0) {
        lastSavedSec = sec
        saveProgress(song.id, snap.currentTime)
      }
    }
  })

  // 启动恢复
  const initialQueue = persisted?.queue ?? []
  const initialIndex = (() => {
    const idx = persisted?.currentIndex ?? -1
    return idx >= 0 && idx < initialQueue.length ? idx : -1
  })()
  const savedProgress = loadProgress()
  const initialTime = (() => {
    if (!savedProgress) return 0
    const song = initialIndex >= 0 ? initialQueue[initialIndex] : null
    return song && song.id === savedProgress.songId ? savedProgress.time : 0
  })()
  const initialQuality = persisted?.quality ?? 'exhigh'
  const initialVolume = persisted?.volume ?? player.getVolume()

  if (initialIndex >= 0 && initialQueue[initialIndex]) {
    const song = initialQueue[initialIndex]
    setTimeout(() => {
      player.load(song, initialQuality)
        .then(() => {
          if (initialTime > 0) {
            try { player.seek(initialTime) } catch {}
          }
        })
        .catch(err => {
          console.warn('[playerStore] 启动恢复播放源失败', err)
        })
    }, 0)
  }

  return {
    queue: initialQueue,
    currentIndex: initialIndex,
    playing: false,
    currentTime: initialTime,
    duration: 0,
    loading: false,
    volume: initialVolume,
    mode: persisted?.mode ?? 'order',
    quality: initialQuality,
    sourceId: null,

    playAll(songs, startIndex = 0, sourceId = null) {
      if (!songs.length) return
      clearProgress()
      set({ queue: songs, currentIndex: startIndex, sourceId, currentTime: 0 })
      savePersist({ ...get(), queue: songs, currentIndex: startIndex })
      const song = songs[startIndex]
      player.load(song, get().quality).then(() => {
        prefetchNext(get())
      }).catch(() => {})
    },

    playSong(song, sourceId = null) {
      const { queue } = get()
      const existIdx = queue.findIndex(s => s.id === song.id)
      clearProgress()
      if (existIdx >= 0) {
        set({ currentIndex: existIdx, sourceId, currentTime: 0 })
        player.load(queue[existIdx], get().quality)
      } else {
        const newQueue = [...queue, song]
        set({ queue: newQueue, currentIndex: newQueue.length - 1, sourceId, currentTime: 0 })
        player.load(song, get().quality)
      }
      savePersist(get())
    },

    playNext(song) {
      const { queue, currentIndex } = get()
      if (!queue.length) return get().playAll([song])
      const newQueue = [...queue]
      newQueue.splice(currentIndex + 1, 0, song)
      set({ queue: newQueue })
      savePersist(get())
    },

    next() {
      const { queue, currentIndex, mode } = get()
      if (!queue.length) return
      let nextIdx: number
      if (mode === 'repeatOne') nextIdx = currentIndex
      else if (mode === 'shuffle') {
        if (queue.length === 1) nextIdx = 0
        else {
          do { nextIdx = Math.floor(Math.random() * queue.length) }
          while (nextIdx === currentIndex)
        }
      } else {
        nextIdx = currentIndex + 1
        if (nextIdx >= queue.length) {
          if (mode === 'repeat') nextIdx = 0
          else { player.pause(); return }
        }
      }
      clearProgress()
      set({ currentIndex: nextIdx, currentTime: 0 })
      player.load(queue[nextIdx], get().quality).then(() => prefetchNext(get()))
      savePersist(get())
    },

    prev() {
      const { queue, currentIndex } = get()
      if (!queue.length) return
      if (player.currentTime > 3) return player.seek(0)
      const prevIdx = currentIndex - 1 < 0 ? queue.length - 1 : currentIndex - 1
      clearProgress()
      set({ currentIndex: prevIdx, currentTime: 0 })
      player.load(queue[prevIdx], get().quality)
      savePersist(get())
    },

    toggle() {
      const { queue, currentIndex, quality } = get()
      if (!queue.length) return
      if (currentIndex < 0) return get().playAll(queue, 0)

      const hasSource = typeof (player as any).hasSource === 'function'
        ? (player as any).hasSource()
        : !!(player as any).audio?.src
      if (!hasSource) {
        const song = queue[currentIndex]
        player.load(song, quality).then(() => {
          player.toggle()
        }).catch(err => {
          console.warn('[playerStore] toggle 重载失败', err)
        })
        return
      }

      player.toggle()
    },

    seek(t) {
      player.seek(t)
      set({ currentTime: t })
      const { queue, currentIndex } = get()
      const song = currentIndex >= 0 ? queue[currentIndex] : null
      if (song) saveProgress(song.id, t)
    },

    setVolume(v) {
      player.setVolume(v)
      set({ volume: v })
      savePersist(get())
    },

    setMode(m) { set({ mode: m }); savePersist(get()) },
    setQuality(q) { set({ quality: q }); savePersist(get()) },

    clear() {
      player.pause()
      clearProgress()
      set({ queue: [], currentIndex: -1, playing: false, currentTime: 0 })
      savePersist(get())
    },
  }
})

// 播放到 80% 预取下一首
function prefetchNext(state: { queue: Song[]; currentIndex: number; mode: PlayMode; quality: Quality }) {
  const { queue, currentIndex, mode, quality } = state
  if (mode === 'repeatOne') return
  const nextIdx = currentIndex + 1
  if (nextIdx < queue.length) prefetchUrl(queue[nextIdx].id, quality)
}