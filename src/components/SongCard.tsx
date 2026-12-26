// src/components/SongCard.tsx
import { Play } from 'lucide-react'

export interface SongLike {
  id: number
  name: string
  ar?: { name: string }[]
  artists?: { name: string }[]
  al?: { picUrl?: string }
  album?: { picUrl?: string }
  picUrl?: string
}

function toHttps(url?: string) {
  return (url || '').replace(/^http:/, 'https:')
}

export default function SongCard({
  song,
  onPlay,
}: {
  song: SongLike
  onPlay?: (song: SongLike) => void
}) {
  const cover = toHttps(song.al?.picUrl || song.album?.picUrl || song.picUrl)
  const artist = (song.ar || song.artists || []).map(a => a.name).join(' / ')

  return (
    <button
      onClick={() => onPlay?.(song)}
      className="group w-[160px] shrink-0 text-left rounded-2xl p-2 bg-neutral-900/60 hover:bg-neutral-800/80 backdrop-blur-xl border border-white/[0.06] hover:border-white/[0.12] transition-all duration-200 hover:-translate-y-1"
      aria-label={`播放 ${song.name}`}
    >
      <div className="relative overflow-hidden rounded-xl aspect-square bg-black/20">
        {cover.startsWith('http') ? (
          <img
            src={`${cover}?param=300y300`}
            alt={song.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-white/30 text-sm">无封面</div>
        )}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
          <span
            className="opacity-0 group-hover:opacity-100 transition-opacity w-10 h-10 rounded-full flex items-center justify-center"
            style={{
              background: 'var(--accent)',
              color: '#fff',
              boxShadow: '0 8px 32px rgba(var(--accent-rgb), 0.35)',
            }}
          >
            <Play size={18} fill="currentColor" className="ml-0.5" />
          </span>
        </div>
      </div>
      <div className="mt-2 px-1">
        <div className="text-sm text-neutral-100 truncate">{song.name}</div>
        <div className="text-xs text-neutral-500 truncate mt-0.5">{artist}</div>
      </div>
    </button>
  )
}

export function PlaylistCard({
  playlist,
  onClick,
}: {
  playlist: {
    id: number
    name: string
    picUrl?: string
    coverImgUrl?: string
    playCount?: number
  }
  onClick?: () => void
}) {
  const cover = toHttps(playlist.coverImgUrl || playlist.picUrl)
  const count = playlist.playCount
    ? playlist.playCount >= 100000000
      ? `${(playlist.playCount / 100000000).toFixed(1)}亿`
      : `${Math.floor(playlist.playCount / 10000)}万`
    : ''

  return (
    <button
      onClick={onClick}
      className="group w-[160px] shrink-0 text-left rounded-2xl p-2 bg-neutral-900/60 hover:bg-neutral-800/80 backdrop-blur-xl border border-white/[0.06] hover:border-white/[0.12] transition-all duration-200 hover:-translate-y-1"
      aria-label={`歌单 ${playlist.name}`}
    >
      <div className="relative rounded-xl overflow-hidden aspect-square bg-black/20">
        {cover.startsWith('http') ? (
          <img
            src={`${cover}?param=300y300`}
            alt={playlist.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-white/30 text-sm">无封面</div>
        )}
      </div>
      <div className="mt-2 px-1">
        <div className="text-sm text-neutral-100 line-clamp-2">{playlist.name}</div>
        {count && <div className="text-xs text-neutral-500 mt-1">{count} 播放</div>}
      </div>
    </button>
  )
}