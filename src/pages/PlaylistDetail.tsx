// src/pages/PlaylistDetail.tsx
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Play, Share2, ListMusic } from 'lucide-react'
import { api } from '../api/NeteaseAdapter'
import { usePlayerStore } from '../store/playerStore'
import SongList from '../components/SongList'
import { shareLink } from '../utils/share'
import type { Playlist, Song } from '../api/types'

export default function PlaylistDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [playlist, setPlaylist] = useState<Playlist | null>(null)
  const [songs, setSongs] = useState<Song[]>([])
  const [loading, setLoading] = useState(true)
  const playAll = usePlayerStore(s => s.playAll)

  useEffect(() => {
    if (!id) return
    let canceled = false
    setLoading(true)
    Promise.all([api.playlistDetail(+id), api.playlistTrackAll(+id)])
      .then(([detail, tracks]) => {
        if (canceled) return
        setPlaylist(detail)
        setSongs(tracks)
      })
      .catch(err => { if (!canceled) console.error('[PlaylistDetail]', err) })
      .finally(() => { if (!canceled) setLoading(false) })
    return () => { canceled = true }
  }, [id])

  if (loading) {
    return (
      <div className="p-6 animate-pulse">
        <div className="w-9 h-9 rounded-full bg-neutral-800/70 mb-4" />
        <div className="flex flex-col sm:flex-row gap-5 sm:gap-8 mb-8">
          <div className="w-36 h-36 sm:w-52 sm:h-52 rounded-2xl bg-neutral-800/70 shrink-0 mx-auto sm:mx-0" />
          <div className="flex-1 flex flex-col justify-end gap-3 min-w-0">
            <div className="h-3 w-12 bg-neutral-800/70 rounded mx-auto sm:mx-0" />
            <div className="h-7 sm:h-9 w-2/3 bg-neutral-800/70 rounded mx-auto sm:mx-0" />
            <div className="h-3.5 w-1/3 bg-neutral-800/70 rounded mx-auto sm:mx-0" />
            <div className="flex gap-3 mt-2 justify-center sm:justify-start">
              <div className="h-10 w-28 rounded-full bg-neutral-800/70" />
              <div className="h-10 w-24 rounded-full bg-neutral-800/70" />
            </div>
          </div>
        </div>
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-12 rounded-xl bg-neutral-900/40" />
          ))}
        </div>
      </div>
    )
  }

  if (!playlist) {
    return (
      <div className="p-6">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-full hover:bg-white/[0.08] text-neutral-400 hover:text-white transition-colors mb-4"
          title="返回"
          aria-label="返回"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl py-16 text-center">
          <ListMusic size={40} className="mx-auto text-neutral-700 mb-3" />
          <div className="text-neutral-300 text-sm mb-1">歌单不存在</div>
          <div className="text-xs text-neutral-500 mb-5">它可能已被删除或链接有误</div>
          <button
            onClick={() => navigate(-1)}
            className="px-5 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] text-sm transition-colors"
          >
            返回上一页
          </button>
        </div>
      </div>
    )
  }

  const cover = (playlist.coverImgUrl || '').replace(/^http:/, 'https:')
  const hasCover = cover.startsWith('http')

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

      <div className="flex flex-col sm:flex-row gap-5 sm:gap-8 mb-8">
        <div className="group relative w-36 h-36 sm:w-52 sm:h-52 rounded-2xl overflow-hidden bg-neutral-800 shrink-0 mx-auto sm:mx-0 shadow-[var(--shadow-lg)] ring-1 ring-white/[0.06]">
          {hasCover ? (
            <img
              src={`${cover}?param=400y400`}
              alt={playlist.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-neutral-600 text-xs">无封面</div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
        </div>

        <div className="flex flex-col justify-end min-w-0 text-center sm:text-left">
          <div className="text-xs font-medium uppercase tracking-wider text-neutral-500 mb-2">歌单</div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight mb-3 line-clamp-2">{playlist.name}</h1>
          <div className="text-sm text-neutral-400 mb-5">
            {playlist.creator?.nickname} · {playlist.trackCount} 首
          </div>
          <div className="flex gap-3 flex-wrap justify-center sm:justify-start">
            <button
              onClick={() => playAll(songs, 0, playlist.id)}
              disabled={!songs.length}
              className="flex items-center gap-2 px-6 py-2.5 bg-accent-gradient hover:brightness-110 disabled:opacity-50 disabled:hover:brightness-100 rounded-full text-sm font-medium transition-all shadow-[var(--shadow-accent)]"
              aria-label="播放全部"
            >
              <Play size={16} fill="currentColor" /> 播放全部
            </button>
            <button
              onClick={() => shareLink(`/playlist/${playlist.id}`, '歌单链接')}
              className="flex items-center gap-2 px-5 py-2.5 bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] rounded-full text-sm transition-colors"
              aria-label="分享歌单"
            >
              <Share2 size={16} /> 分享
            </button>
          </div>
        </div>
      </div>

      {songs.length > 0 ? (
        <SongList songs={songs} sourceId={playlist.id} />
      ) : (
        <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl py-16 text-center text-neutral-500 text-sm">
          这个歌单还没有可播放的歌曲
        </div>
      )}
    </div>
  )
}