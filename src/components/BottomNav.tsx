// src/components/BottomNav.tsx
import { NavLink } from 'react-router-dom'
import { Home, Compass, Search, Heart, Settings as SettingsIcon } from 'lucide-react'

const links = [
  { to: '/home', label: '主页', Icon: Home },
  { to: '/discover', label: '发现', Icon: Compass },
  { to: '/search', label: '搜索', Icon: Search },
  { to: '/my', label: '我的', Icon: Heart },
  { to: '/settings', label: '设置', Icon: SettingsIcon },
]

export default function BottomNav() {
  return (
    <nav
      className="h-14 bg-neutral-950/80 backdrop-blur-xl border-t border-white/[0.06]
                 pb-[env(safe-area-inset-bottom)] box-content"
      aria-label="底部导航"
    >
      <div className="h-14 flex items-stretch">
        {links.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/home'}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center gap-1 text-[11px] transition-colors ${
                isActive
                  ? 'text-accent'
                  : 'text-neutral-500 hover:text-neutral-300'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={20} className={isActive ? 'text-accent' : ''} />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}