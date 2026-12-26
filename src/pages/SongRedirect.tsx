// src/pages/SongRedirect.tsx
import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api/NeteaseAdapter'
import { usePlayerStore } from '../store/playerStore'

export default function SongRedirect() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const playAll = usePlayerStore(s => s.playAll)

  useEffect(() => {
    if (!id) {
      navigate('/home', { replace: true })
      return
    }
    let canceled = false
    api.songDetail([+id])
      .then(songs => {
        if (canceled) return
        if (songs.length > 0) {
          playAll(songs, 0)
          navigate('/now-playing', { replace: true })
        } else {
          navigate('/home', { replace: true })
        }
      })
      .catch(() => { if (!canceled) navigate('/home', { replace: true }) })
    return () => { canceled = true }
  }, [id, navigate, playAll])

  return (
    <div className="p-6 min-h-[50vh] flex flex-col items-center justify-center text-neutral-500 gap-3">
      <div className="w-8 h-8 rounded-full border-2 border-white/[0.1] border-t-accent animate-spin" />
      <div className="text-sm">正在打开歌曲...</div>
    </div>
  )
}