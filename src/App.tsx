// src/App.tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import Discover from './pages/Discover'
import Search from './pages/Search'
import PlaylistDetail from './pages/PlaylistDetail'
import NowPlaying from './pages/NowPlaying'
import { useEffect } from 'react'
import { bindMediaSession, updateMediaSession } from './player/mediaSession'
import { usePlayerStore } from './store/playerStore'
import Toplist from './pages/Toplist'
import { useHistoryTracker } from './hooks/useHistoryTracker'
import MyMusic from './pages/MyMusic'
import Liked from './pages/Liked'
import History from './pages/History'
import LocalPlaylistDetail from './pages/LocalPlaylistDetail'
import Settings from './pages/Settings'
import { useThemeStore } from './store/themeStore'
import AlbumDetail from './pages/AlbumDetail'
import ArtistDetail from './pages/ArtistDetail'
import { extractThemeColor } from './utils/colorExtract'
import SongRedirect from './pages/SongRedirect'
import Test from './pages/test'
import TestPlaying from './pages/TestPlaying'
import Home from './pages/Home'
import { useBgImageStore } from './store/bgImageStore'

function MediaSessionSync() {
  useHistoryTracker()
  const initTheme = useThemeStore(s => s.initTheme)
  const setCoverColor = useThemeStore(s => s.setCoverColor)
  const themeId = useThemeStore(s => s.themeId)
  const { queue, currentIndex, playing } = usePlayerStore()
  const song = currentIndex >= 0 ? queue[currentIndex] : null
  const bgRefresh = useBgImageStore(s => s.refresh)
  const bgUrl = useBgImageStore(s => s.url)

  useEffect(() => { initTheme() }, [initTheme])
  useEffect(() => { bindMediaSession() }, [])
  useEffect(() => { updateMediaSession(song, playing) }, [song, playing])

  useEffect(() => {
    if (themeId !== 'cover' || !song?.al?.picUrl) {
      setCoverColor(null)
      return
    }
    let canceled = false
    extractThemeColor(song.al.picUrl).then(c => {
      if (!canceled) setCoverColor(c)
    })
    return () => { canceled = true }
  }, [themeId, song?.id, setCoverColor])
  useEffect(() => {
  // 页面打开时如果没有有效 blob（刷新后 blob 失效），重新拉一张
  if (!bgUrl || !bgUrl.startsWith('blob:')) {
    bgRefresh()
  }
}, []) // 只在挂载时执行一次
  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <MediaSessionSync />
      <Routes>
        {/* 全屏播放页，独立于 MainLayout */}
        <Route path="/now-playing" element={<NowPlaying />} />
        {/* 测试全屏播放页，独立于 MainLayout */}
        <Route path="/test-playing" element={<TestPlaying />} />
        <Route element={<MainLayout />}>
          <Route path="/test" element={<Test />} />
          <Route path="/home" element={<Home />} />
          <Route path="/discover" element={<Discover />} />
          <Route path="/" element={<Navigate to="/home" replace />} />
          <Route path="/search" element={<Search />} />
          <Route path="/playlist/:id" element={<PlaylistDetail />} />
          <Route path="/toplist" element={<Toplist />} />
          <Route path="/my-music" element={<MyMusic />} />
          <Route path="/my" element={<MyMusic />} />
          <Route path="/liked" element={<Liked />} />
          <Route path="/history" element={<History />} />
          <Route path="/local-playlist/:id" element={<LocalPlaylistDetail />} />
          <Route path="/album/:id" element={<AlbumDetail />} />
          <Route path="/artist/:id" element={<ArtistDetail />} />
          <Route path="/song/:id" element={<SongRedirect />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}