// src/components/GlobalBackground.tsx
import { useEffect } from 'react'
import { useBgImageStore } from '../store/bgImageStore'
import { useCustomBgStore } from '../store/customBgStore'

export default function GlobalBackground() {
  const { url, blur, opacity, error, markError } = useBgImageStore()
  const { objectUrl, loadFromDB } = useCustomBgStore()

  useEffect(() => { loadFromDB() }, [loadFromDB])

  // 自定义图优先；否则 API 图；都无则纯色
  const finalUrl = objectUrl || (error ? null : url)

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-neutral-950">
      {finalUrl && (
        <img
          src={finalUrl}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
          style={{
            filter: `blur(${blur}px)`,
            opacity,
            transform: 'scale(1.08)',
          }}
          onError={() => {
            if (!objectUrl) markError()
          }}
        />
      )}
      <div className="absolute inset-0 bg-neutral-950/70" />
      <div className="absolute inset-0 bg-gradient-to-b from-neutral-950/40 via-transparent to-neutral-950/60" />
    </div>
  )
}