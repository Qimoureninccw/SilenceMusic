// src/components/SongList.tsx
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Play, Pause, Plus, Heart, ListPlus, Trash2, Share2, MoreHorizontal, X,
} from 'lucide-react'
import { usePlayerStore } from '../store/playerStore'
import { useUserStore } from '../store/userStore'
import type { Song } from '../api/types'
import { shareLink } from '../utils/share'

function fmt(ms: number) {
  if (!ms) return '--:--'
  const s = Math.floor(ms / 1000)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

interface Props {
  songs: Song[]
  sourceId?: number | null
  showAlbum?: boolean
  onRemove?: (song: Song) => void
}

export default function SongList({
  songs,
  sourceId = null,
  showAlbum = true,
  onRemove,
}: Props) {
  const playAll = usePlayerStore(s => s.playAll)
  const playNext = usePlayerStore(s => s.playNext)
  const currentIndex = usePlayerStore(s => s.currentIndex)
  const queue = usePlayerStore(s => s.queue)
  const playing = usePlayerStore(s => s.playing)
  const toggle = usePlayerStore(s => s.toggle)

  const likedIds = useUserStore(s => s.likedIds)
  const toggleLike = useUserStore(s => s.toggleLike)
  const playlists = useUserStore(s => s.playlists)
  const addToPlaylist = useUserStore(s => s.addToPlaylist)

  const [menuSong, setMenuSong] = useState<Song | null>(null)
  const [moreSong, setMoreSong] = useState<Song | null>(null)

  const currentId = currentIndex >= 0 ? queue[currentIndex]?.id : null

  const handlePlay = (index: number) => {
    if (songs[index].id === currentId) {
      toggle()
      return
    }
    playAll(songs, index, sourceId)
  }

  return (
    <div className="text-sm">
      {/* 表头：桌面显示，移动端隐藏 */}
      <div className="hidden md:grid grid-cols-[40px_1fr_1fr_140px] gap-3 px-3 py-2 text-xs text-neutral-400 border-b border-white/[0.06] bg-neutral-900/60 backdrop-blur-xl rounded-t-xl">
        <div className="text-center">#</div>
        <div>标题</div>
        {showAlbum && <div>专辑</div>}
        <div className="text-right pr-2">时长</div>
      </div>

      {/* 列表 */}
      <div className="divide-y divide-white/[0.04] bg-neutral-900/40 backdrop-blur-xl rounded-b-xl border border-white/[0.06] border-t-0">
        {songs.map((song, i) => {
          const isCurrent = song.id === currentId
          const isLiked = likedIds.includes(song.id)
          const cover = (song.al?.picUrl || '').replace(/^http:/, 'https:')
          //const artists = Array.isArray(song.ar) && song.ar.length > 0
            //? song.ar.map(a => a?.name).filter(Boolean).join(' / ')
            //: '未知歌手'

          return (
            <div
              key={`${song.id}-${i}`}
              onClick={() => handlePlay(i)}
              className={`group flex md:grid md:grid-cols-[40px_1fr_1fr_140px] items-center gap-3 px-2 md:px-3 py-2.5 md:py-2 min-h-[56px] rounded-lg cursor-pointer transition-colors ${isCurrent ? 'text-accent bg-accent/[0.08]' : 'text-neutral-200'} hover:bg-white/[0.06]`}
              role="button"
              tabIndex={0}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handlePlay(i) } }}
              aria-label={`播放 ${song.name}`}
            >
              {/* 序号 / 播放按钮（桌面） */}
              <div className="hidden md:flex items-center justify-center text-neutral-500 w-6 shrink-0">
                {isCurrent && playing ? (
                  <button
                    onClick={e => { e.stopPropagation(); toggle() }}
                    className="text-accent"
                    aria-label="暂停"
                  >
                    <Pause size={14} fill="currentColor" />
                  </button>
                ) : (
                  <>
                    <span className="group-hover:hidden tabular-nums">{i + 1}</span>
                    <button
                      onClick={e => { e.stopPropagation(); handlePlay(i) }}
                      className="hidden group-hover:inline-flex text-white"
                      aria-label="播放"
                    >
                      <Play size={14} fill="currentColor" />
                    </button>
                  </>
                )}
              </div>

              {/* 歌曲信息 */}
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-neutral-800 shrink-0 ring-1 ring-white/[0.06]">
                  {cover.startsWith('http') ? (
                    <img
                      src={`${cover}?param=80y80`}
                      alt=""
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-neutral-600 text-[9px]">无</div>
                  )}
                  {isCurrent && playing && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                      <span className="flex gap-0.5 items-end h-3">
                        <span className="w-0.5 bg-accent rounded-full animate-[eq_0.8s_ease-in-out_infinite]" style={{ height: '40%' }} />
                        <span className="w-0.5 bg-accent rounded-full animate-[eq_0.8s_ease-in-out_infinite_0.15s]" style={{ height: '80%' }} />
                        <span className="w-0.5 bg-accent rounded-full animate-[eq_0.8s_ease-in-out_infinite_0.3s]" style={{ height: '55%' }} />
                      </span>
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <div className={`truncate ${isCurrent ? 'text-accent font-medium' : ''}`}>
                    {song.name}
                  </div>
                  <div className="truncate text-xs text-neutral-500 mt-0.5">
                    {song.ar?.map((a, idx) => (
                      <span key={`${a.id}-${idx}`}>
                        <Link
                          to={`/artist/${a.id}`}
                          onClick={e => e.stopPropagation()}
                          className="hover:text-white hover:underline transition-colors"
                        >
                          {a.name}
                        </Link>
                        {idx < song.ar.length - 1 && ' / '}
                      </span>
                    )) ?? ''}
                  </div>
                </div>
              </div>

              {/* 专辑（桌面） */}
              {showAlbum && (
                <div className="hidden md:block truncate text-neutral-400 text-xs">
                  {song.al?.id ? (
                    <Link
                      to={`/album/${song.al.id}`}
                      onClick={e => e.stopPropagation()}
                      className="hover:text-white hover:underline transition-colors"
                    >
                      {song.al.name}
                    </Link>
                  ) : (
                    song.al?.name ?? ''
                  )}
                </div>
              )}

              {/* 操作区 */}
              <div className="flex items-center justify-end gap-2 md:gap-3 text-neutral-500 text-xs shrink-0">
                {/* 喜欢：桌面悬停显示，移动端常显 */}
                <button
                  onClick={e => { e.stopPropagation(); toggleLike(song.id) }}
                  className={`p-1.5 rounded-lg transition-colors ${
                    isLiked
                      ? 'text-accent'
                      : 'text-neutral-500 hover:text-white md:opacity-0 md:group-hover:opacity-100'
                  }`}
                  title={isLiked ? '取消喜欢' : '喜欢'}
                  aria-label={isLiked ? '取消喜欢' : '喜欢'}
                >
                  <Heart size={16} fill={isLiked ? 'currentColor' : 'none'} />
                </button>

                {/* 桌面：更多操作直接展开 */}
                <button
                  onClick={e => { e.stopPropagation(); setMenuSong(song) }}
                  className="hidden md:inline-flex p-1.5 rounded-lg text-neutral-500 hover:text-white md:opacity-0 md:group-hover:opacity-100 transition-colors"
                  title="添加到歌单"
                  aria-label="添加到歌单"
                >
                  <ListPlus size={16} />
                </button>
                <button
                  onClick={e => { e.stopPropagation(); playNext(song) }}
                  className="hidden md:inline-flex p-1.5 rounded-lg text-neutral-500 hover:text-white md:opacity-0 md:group-hover:opacity-100 transition-colors"
                  title="下一首播放"
                  aria-label="下一首播放"
                >
                  <Plus size={16} />
                </button>
                <button
                  onClick={e => { e.stopPropagation(); shareLink(`/song/${song.id}`, '歌曲链接') }}
                  className="hidden md:inline-flex p-1.5 rounded-lg text-neutral-500 hover:text-white md:opacity-0 md:group-hover:opacity-100 transition-colors"
                  title="分享"
                  aria-label="分享"
                >
                  <Share2 size={16} />
                </button>
                {onRemove && (
                  <button
                    onClick={e => {
                      e.stopPropagation()
                      if (confirm(`从歌单移除「${song.name}」？`)) onRemove(song)
                    }}
                    className="hidden md:inline-flex p-1.5 rounded-lg text-neutral-500 hover:text-red-500 md:opacity-0 md:group-hover:opacity-100 transition-colors"
                    title="从歌单移除"
                    aria-label="从歌单移除"
                  >
                    <Trash2 size={16} />
                  </button>
                )}

                {/* 移动端：更多菜单 */}
                <button
                  onClick={e => { e.stopPropagation(); setMoreSong(song) }}
                  className="md:hidden p-1.5 rounded-lg text-neutral-500 hover:text-white transition-colors"
                  title="更多操作"
                  aria-label="更多操作"
                >
                  <MoreHorizontal size={18} />
                </button>

                {/* 时长（桌面） */}
                <span className="hidden md:inline-block w-10 text-right tabular-nums text-neutral-500">
                  {fmt(song.dt)}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {songs.length === 0 && (
        <div className="text-center py-16 text-neutral-500 bg-neutral-900/60 border border-white/[0.06] rounded-2xl">
          没有歌曲
        </div>
      )}

      {/* 移动端更多操作弹窗 */}
      {moreSong && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-end md:items-center justify-center"
          onClick={() => setMoreSong(null)}
        >
          <div
            className="w-full md:w-80 bg-neutral-900 rounded-t-2xl md:rounded-2xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] border border-white/[0.08] md:border-white/[0.06]"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">{moreSong.name}</div>
                <div className="text-xs text-neutral-500 truncate">
                  {moreSong.ar?.map(a => a.name).join(' / ') ?? ''}
                </div>
              </div>
              <button
                onClick={() => setMoreSong(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:text-white hover:bg-white/[0.06]"
                aria-label="关闭"
              >
                <X size={18} />
              </button>
            </div>
            <div className="space-y-1">
              <button
                onClick={() => { setMenuSong(moreSong); setMoreSong(null) }}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm hover:bg-white/[0.06] transition-colors text-left"
              >
                <ListPlus size={18} className="text-neutral-400" />
                添加到歌单
              </button>
              <button
                onClick={() => { playNext(moreSong); setMoreSong(null) }}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm hover:bg-white/[0.06] transition-colors text-left"
              >
                <Plus size={18} className="text-neutral-400" />
                下一首播放
              </button>
              <button
                onClick={() => { shareLink(`/song/${moreSong.id}`, '歌曲链接'); setMoreSong(null) }}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm hover:bg-white/[0.06] transition-colors text-left"
              >
                <Share2 size={18} className="text-neutral-400" />
                分享
              </button>
              {onRemove && (
                <button
                  onClick={() => {
                    if (confirm(`从歌单移除「${moreSong.name}」？`)) {
                      onRemove(moreSong)
                    }
                    setMoreSong(null)
                  }}
                  className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-red-400 hover:bg-red-950/40 transition-colors text-left"
                >
                  <Trash2 size={18} />
                  从歌单移除
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 加入歌单弹窗 */}
      {menuSong && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => setMenuSong(null)}
        >
          <div
            className="bg-neutral-900 rounded-t-2xl md:rounded-2xl p-5 w-full md:w-80 max-h-[70vh] overflow-y-auto border border-white/[0.08] md:border-white/[0.06] pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-1">
              <div className="text-base font-semibold">添加到歌单</div>
              <button
                onClick={() => setMenuSong(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:text-white hover:bg-white/[0.06]"
                aria-label="关闭"
              >
                <X size={18} />
              </button>
            </div>
            <div className="text-xs text-neutral-500 mb-4 truncate">{menuSong.name}</div>

            {playlists.length === 0 ? (
              <div className="text-sm text-neutral-500 py-6 text-center">
                还没有歌单，去「我的音乐」创建一个
              </div>
            ) : (
              <div className="space-y-1">
                {playlists.map(pl => {
                  const already = pl.songIds.includes(menuSong.id)
                  return (
                    <button
                      key={pl.id}
                      disabled={already}
                      onClick={() => {
                        addToPlaylist(pl.id, menuSong.id)
                        setMenuSong(null)
                      }}
                      className={`w-full text-left px-3 py-3 rounded-xl text-sm flex items-center justify-between transition-colors ${
                        already
                          ? 'text-neutral-600 cursor-not-allowed'
                          : 'hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="truncate">{pl.name}</span>
                      <span className="text-xs text-neutral-500 shrink-0 ml-2">
                        {already ? '已添加' : `${pl.songIds.length} 首`}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}

            <button
              onClick={() => setMenuSong(null)}
              className="w-full mt-4 py-2.5 bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] rounded-xl text-sm transition-colors"
            >
              取消
            </button>
          </div>
        </div>
      )}
    </div>
  )
}