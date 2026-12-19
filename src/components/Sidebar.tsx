// src/components/Sidebar.tsx
import { useMemo, useState, useEffect } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  Home, Compass, Search, BarChart3, Heart, Settings as SettingsIcon,
  History as HistoryIcon, Play, ListMusic, ChevronDown, Plus,
} from 'lucide-react'
import { useUserStore } from '../store/userStore'
import { usePlayerStore } from '../store/playerStore'

const links = [
  { to: '/home', label: '主页', Icon: Home },
  { to: '/discover', label: '发现音乐', Icon: Compass },
  { to: '/search', label: '搜索', Icon: Search },
  { to: '/toplist', label: '排行榜', Icon: BarChart3 },
  { to: '/my', label: '我的音乐', Icon: Heart },
  { to: '/settings', label: '设置', Icon: SettingsIcon },
]

const RECENT_LIMIT = 6

/* 折叠状态持久化 */
function useCollapsed(key: string, defaultValue = false) {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      const v = localStorage.getItem(key)
      return v === null ? defaultValue : v === '1'
    } catch {
      return defaultValue
    }
  })
  useEffect(() => {
    try { localStorage.setItem(key, collapsed ? '1' : '0') } catch {}
  }, [key, collapsed])
  return [collapsed, setCollapsed] as const
}

/* 区块标题（可折叠） */
function SectionHeader({
  icon,
  title,
  collapsed,
  onToggle,
  action,
}: {
  icon: React.ReactNode
  title: string
  collapsed: boolean
  onToggle: () => void
  action?: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between px-5 py-2 shrink-0">
      <button
        onClick={onToggle}
        className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-neutral-500 hover:text-neutral-300 transition-colors"
        aria-expanded={!collapsed}
        aria-label={`${collapsed ? '展开' : '折叠'}${title}`}
      >
        <ChevronDown
          size={13}
          className={`transition-transform duration-200 ${collapsed ? '-rotate-90' : ''}`}
        />
        {icon}
        {title}
      </button>
      {action}
    </div>
  )
}

export default function Sidebar() {
  const navigate = useNavigate()
  const history = useUserStore(s => s.history)
  const playlists = useUserStore(s => s.playlists)
  const likedIds = useUserStore(s => s.likedIds)
  const createPlaylist = useUserStore(s => s.createPlaylist)

  const playAll = usePlayerStore(s => s.playAll)
  const queue = usePlayerStore(s => s.queue)
  const currentIndex = usePlayerStore(s => s.currentIndex)
  const playing = usePlayerStore(s => s.playing)
  const currentSongId = currentIndex >= 0 ? queue[currentIndex]?.id : undefined

  const [recentCollapsed, setRecentCollapsed] = useCollapsed('sidebar.recent.collapsed', false)
  const [playlistCollapsed, setPlaylistCollapsed] = useCollapsed('sidebar.playlist.collapsed', false)

  // 最近播放：按 playedAt 倒序 + 按歌曲 id 去重（保留最新一次）
  const recent = useMemo(() => {
    if (!history?.length) return []
    const hasTime = history.some((h: any) => typeof h?.playedAt === 'number')
    const sorted = hasTime
      ? [...history].sort((a: any, b: any) => (b.playedAt ?? 0) - (a.playedAt ?? 0))
      : [...history].reverse()

    const seen = new Set<number>()
    const list: typeof history = []
    for (const h of sorted) {
      const sid = h?.song?.id
      if (!sid || seen.has(sid)) continue
      seen.add(sid)
      list.push(h)
      if (list.length >= RECENT_LIMIT) break
    }
    return list
  }, [history])

  const recentSongs = useMemo(() => recent.map(h => h.song), [recent])

  return (
    <aside className="w-56 shrink-0 bg-neutral-950/80 backdrop-blur-xl border-r border-white/[0.06] flex-col hidden md:flex">
      {/* Logo */}
      <div className="h-14 flex items-center px-5 shrink-0">
        <span className="text-lg font-bold tracking-tight text-accent">Silence Music</span>
      </div>

      {/* 主导航 */}
      <nav className="py-2 shrink-0">
        {links.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/home' || to === '/'}
            className={({ isActive }) =>
              `relative flex items-center gap-3 px-5 py-2.5 text-sm transition-colors ${
                isActive
                  ? 'text-white bg-white/[0.06]'
                  : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full transition-all ${
                    isActive ? 'bg-accent opacity-100' : 'opacity-0'
                  }`}
                />
                <Icon size={18} className={isActive ? 'text-accent' : ''} />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mx-5 my-2 h-px bg-white/[0.06] shrink-0" />

      {/* 可滚动区域 */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-3">
        {/* ===== 最近播放 ===== */}
        <div className="mb-2">
          <SectionHeader
            icon={<HistoryIcon size={13} />}
            title="最近播放"
            collapsed={recentCollapsed}
            onToggle={() => setRecentCollapsed(v => !v)}
            action={
              history.length > 0 && !recentCollapsed ? (
                <button
                  onClick={() => navigate('/history')}
                  className="text-[11px] text-neutral-500 hover:text-white transition-colors"
                  aria-label="查看全部播放历史"
                >
                  全部 →
                </button>
              ) : null
            }
          />

          {!recentCollapsed && (
            recent.length === 0 ? (
              <div className="px-5 py-2 text-xs text-neutral-600 leading-relaxed">
                还没有播放记录
              </div>
            ) : (
              <div className="px-2 space-y-0.5">
                {recent.map((h, idx) => {
                  const s = h.song
                  const cover = (s.al?.picUrl || '').replace(/^http:/, 'https:')
                  const artists = Array.isArray(s.ar) && s.ar.length > 0
                    ? s.ar.map(a => a?.name).filter(Boolean).join(' / ')
                    : '未知歌手'
                  const active = s.id === currentSongId
                  return (
                    <button
                      key={`${s.id}-${idx}`}
                      onClick={() => playAll(recentSongs, idx)}
                      className={`group w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                        active ? 'bg-accent/10 ring-1 ring-accent/30' : 'hover:bg-white/[0.05]'
                      }`}
                      title={`${s.name} - ${artists}`}
                      aria-label={`播放 ${s.name}`}
                    >
                      <div className="relative w-9 h-9 rounded-md overflow-hidden bg-neutral-800 shrink-0 ring-1 ring-white/[0.06]">
                        {cover.startsWith('http') ? (
                          <img
                            src={`${cover}?param=80y80`}
                            alt={s.name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-neutral-600 text-[9px]">无</div>
                        )}
                        <div
                          className={`absolute inset-0 flex items-center justify-center bg-black/50 transition-opacity ${
                            active ? 'opacity-0' : 'opacity-0 group-hover:opacity-100'
                          }`}
                        >
                          <Play size={14} fill="currentColor" className="text-white ml-0.5" />
                        </div>
                        {active && playing && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                            <span className="flex gap-0.5 items-end h-3">
                              <span className="w-0.5 bg-accent rounded-full animate-[eq_0.8s_ease-in-out_infinite]" style={{ height: '40%' }} />
                              <span className="w-0.5 bg-accent rounded-full animate-[eq_0.8s_ease-in-out_infinite_0.15s]" style={{ height: '80%' }} />
                              <span className="w-0.5 bg-accent rounded-full animate-[eq_0.8s_ease-in-out_infinite_0.3s]" style={{ height: '55%' }} />
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className={`text-xs truncate transition-colors ${
                          active ? 'text-accent font-medium' : 'text-neutral-200 group-hover:text-white'
                        }`}>
                          {s.name}
                        </div>
                        <div className="text-[11px] text-neutral-500 truncate mt-0.5">{artists}</div>
                      </div>
                    </button>
                  )
                })}
              </div>
            )
          )}
        </div>

        {/* ===== 我的歌单 ===== */}
        <div>
          <SectionHeader
            icon={<ListMusic size={13} />}
            title="我的歌单"
            collapsed={playlistCollapsed}
            onToggle={() => setPlaylistCollapsed(v => !v)}
            action={
              !playlistCollapsed ? (
                <button
                  onClick={() => {
                    const name = prompt('歌单名称')
                    if (name?.trim()) createPlaylist(name.trim())
                  }}
                  className="p-1 rounded-md text-neutral-500 hover:text-white hover:bg-white/[0.06] transition-colors"
                  title="新建歌单"
                  aria-label="新建歌单"
                >
                  <Plus size={14} />
                </button>
              ) : null
            }
          />

          {!playlistCollapsed && (
            <div className="px-2 space-y-0.5">
              {/* 我喜欢的音乐 */}
              <button
                onClick={() => navigate('/liked')}
                className="group w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-white/[0.05] transition-colors"
                aria-label="我喜欢的音乐"
              >
                <div className="w-9 h-9 rounded-md overflow-hidden bg-accent/10 ring-1 ring-accent/20 flex items-center justify-center shrink-0">
                  <Heart size={16} className="text-accent" fill="currentColor" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs truncate text-neutral-200 group-hover:text-white transition-colors">
                    我喜欢的音乐
                  </div>
                  <div className="text-[11px] text-neutral-500 mt-0.5">{likedIds.length} 首</div>
                </div>
              </button>

              {/* 自建歌单 */}
              {playlists.length === 0 ? (
                <div className="px-3 py-2 text-xs text-neutral-600 leading-relaxed">
                  还没有歌单，点上方 + 新建
                </div>
              ) : (
                playlists.map(p => (
                  <button
                    key={p.id}
                    onClick={() => navigate(`/local-playlist/${p.id}`)}
                    className="group w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-white/[0.05] transition-colors"
                    title={p.name}
                    aria-label={`歌单 ${p.name}`}
                  >
                    <div className="w-9 h-9 rounded-md overflow-hidden bg-gradient-to-br from-neutral-800 to-neutral-900 ring-1 ring-white/[0.06] flex items-center justify-center shrink-0">
                      <ListMusic size={16} className="text-neutral-600 group-hover:text-neutral-400 transition-colors" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs truncate text-neutral-200 group-hover:text-white transition-colors">
                        {p.name}
                      </div>
                      <div className="text-[11px] text-neutral-500 mt-0.5">{p.songIds.length} 首</div>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}