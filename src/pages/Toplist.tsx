// src/pages/Toplist.tsx
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Trophy, ListMusic } from 'lucide-react'
import { api } from '../api/NeteaseAdapter'

interface TopItem {
  id: number
  name: string
  coverImgUrl: string
  updateFrequency: string
  description?: string
  trackNumberUpdateTime?: number
}

function SectionTitle({ icon, children }: { icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-medium uppercase tracking-wider text-neutral-500 mb-4 flex items-center gap-2">
      {icon}
      {children}
    </h2>
  )
}

function toHttps(url?: string) {
  return (url || '').replace(/^http:/, 'https:')
}

export default function Toplist() {
  const [lists, setLists] = useState<TopItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let canceled = false
    api.toplist()
      .then(data => {
        if (!canceled) setLists(data ?? [])
      })
      .catch(err => console.error('[Toplist]', err))
      .finally(() => { if (!canceled) setLoading(false) })
    return () => { canceled = true }
  }, [])

  if (loading) {
    return (
      <div className="p-6 space-y-10 animate-pulse">
        <div>
          <div className="h-4 w-20 bg-neutral-800 rounded mb-4" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex gap-4 bg-neutral-900/60 border border-white/[0.06] rounded-2xl p-3">
                <div className="w-24 h-24 rounded-xl bg-neutral-800/70 shrink-0" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-3.5 w-3/4 bg-neutral-800/70 rounded" />
                  <div className="h-3 w-1/2 bg-neutral-800/70 rounded" />
                  <div className="h-3 w-full bg-neutral-800/70 rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const official = lists.slice(0, 4)
  const others = lists.slice(4)

  if (lists.length === 0) {
    return (
      <div className="p-6">
        <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl py-16 text-center text-neutral-500 text-sm">
          暂无榜单数据
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-12 animate-fade-up">
      {/* 官方榜 */}
      <section>
        <SectionTitle icon={<Trophy size={14} />}>官方榜</SectionTitle>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {official.map(item => {
            const cover = toHttps(item.coverImgUrl)
            return (
              <Link
                key={item.id}
                to={`/playlist/${item.id}`}
                className="group flex gap-4 bg-neutral-900/60 border border-white/[0.06] hover:bg-neutral-800/80 hover:border-white/[0.12] rounded-2xl p-3 transition-all duration-300 hover:-translate-y-0.5"
              >
                <div className="relative w-24 h-24 shrink-0 rounded-xl overflow-hidden bg-neutral-800 ring-1 ring-white/[0.06]">
                  {cover.startsWith('http') ? (
                    <img
                      src={`${cover}?param=200y200`}
                      alt={item.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-neutral-600 text-[10px]">
                      无封面
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex flex-col justify-center">
                  <div className="font-semibold truncate mb-1 text-neutral-100 group-hover:text-white transition-colors">
                    {item.name}
                  </div>
                  <div className="text-xs text-neutral-500 truncate mb-2">
                    {item.updateFrequency}
                  </div>
                  <div className="text-xs text-neutral-400 line-clamp-2 leading-relaxed">
                    {item.description ?? ''}
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* 更多榜单 */}
      {others.length > 0 && (
        <section>
          <SectionTitle icon={<ListMusic size={14} />}>更多榜单</SectionTitle>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 stagger">
            {others.map(item => {
              const cover = toHttps(item.coverImgUrl)
              return (
                <Link key={item.id} to={`/playlist/${item.id}`} className="group cursor-pointer">
                  <div className="relative aspect-square overflow-hidden rounded-xl bg-neutral-800 ring-1 ring-white/[0.05] transition-all duration-300 group-hover:ring-white/[0.12] group-hover:-translate-y-0.5">
                    {cover.startsWith('http') ? (
                      <img
                        src={`${cover}?param=300y300`}
                        alt={item.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-neutral-600 text-xs">
                        无封面
                      </div>
                    )}
                  </div>
                  <div className="mt-2.5 text-sm font-medium line-clamp-2 text-neutral-100 group-hover:text-white transition-colors">
                    {item.name}
                  </div>
                  <div className="text-xs text-neutral-500 line-clamp-1 mt-0.5">
                    {item.updateFrequency}
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}