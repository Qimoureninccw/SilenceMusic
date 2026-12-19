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
        <div className="flex-1 flex overflow-hidden min-h-0">
          <Sidebar />
          <main className="flex-1 min-w-0 overflow-y-auto pb-14 md:pb-0">
            <Outlet />
          </main>
        </div>
        <PlayerBar />
        <BottomNav />
      </div>
    </>
  )
}