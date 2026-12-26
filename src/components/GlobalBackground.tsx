// src/components/GlobalBackground.tsx
import { useBgImageStore } from '../store/bgImageStore'

export default function GlobalBackground() {
  const { url, blur, opacity, error, markError } = useBgImageStore()

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-neutral-950">
      {url && !error && (
        <img
          src={url}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
          style={{
            filter: `blur(${blur}px)`,
            opacity,
            transform: 'scale(1.08)',
          }}
          onError={() => markError()}
        />
      )}
      {/* 暗色遮罩：比之前更深，保证前景文字可读 */}
      <div className="absolute inset-0 bg-neutral-950/70" />
      {/* 顶部/底部渐变，让内容区更稳 */}
      <div className="absolute inset-0 bg-gradient-to-b from-neutral-950/40 via-transparent to-neutral-950/60" />
    </div>
  )
}