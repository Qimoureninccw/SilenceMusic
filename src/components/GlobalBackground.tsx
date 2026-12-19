// src/components/GlobalBackground.tsx
import { useBgImageStore } from '../store/bgImageStore'

export default function GlobalBackground() {
  const { url, blur, opacity, error } = useBgImageStore()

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
            transform: 'scale(1.08)', // 防止 blur 边缘露白
          }}
          onError={() => useBgImageStore.setState({ error: true })}
        />
      )}
      {/* 暗色遮罩，保证文字可读；纯色兜底时也有一层 */}
      <div className="absolute inset-0 bg-neutral-950/50" />
    </div>
  )
}