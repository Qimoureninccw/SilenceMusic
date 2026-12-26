// src/layouts/MainLayout.tsx
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import PlayerBar from '../components/PlayerBar'
import BottomNav from '../components/BottomNav'
import GlobalBackground from '../components/GlobalBackground'

export default function MainLayout() {
  return (
    <>
      <GlobalBackground />
      <div className="h-screen flex flex-col bg-transparent text-white relative">
        {/* 内容区：桌面侧栏 + main */}
        <div className="flex-1 flex overflow-hidden min-h-0">
          <Sidebar />
          <main
            className="flex-1 min-w-0 overflow-y-auto
                       pb-[calc(3.5rem+3.5rem+env(safe-area-inset-bottom))]
                       md:pb-0"
          >
            <Outlet />
          </main>
        </div>

        {/* 桌面端底部播放条 */}
        <div className="hidden md:block shrink-0">
          <PlayerBar />
        </div>

        {/* 移动端底部：迷你播放条 + BottomNav 固定堆叠 */}
        <div className="md:hidden fixed left-0 right-0 bottom-0 z-30 flex flex-col">
          <PlayerBar />
          <BottomNav />
        </div>
      </div>
    </>
  )
}