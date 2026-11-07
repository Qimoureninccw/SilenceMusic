// src/utils/colorExtract.ts

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  let h = 0, s = 0
  const l = (max + min) / 2

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break
      case g: h = (b - r) / d + 2; break
      case b: h = (r - g) / d + 4; break
    }
    h /= 6
  }
  return [h * 360, s * 100, l * 100]
}

function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  s /= 100; l /= 100
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => {
    const color = l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
    return Math.round(255 * color)
  }
  return { r: f(0), g: f(8), b: f(4) }
}

export interface ExtractedColors {
  accent: string        // 主色 hex
  accentHover: string   
  accentRgb: string     // "r, g, b"
  secondary: string     // 辅色 hex（互补色，用于背景）
}

export async function extractThemeColor(
  imageUrl: string,
  opts: { saturationCap?: number; lightness?: number } = {},
): Promise<ExtractedColors | null> {
  const { saturationCap = 60, lightness = 55 } = opts

  return new Promise(resolve => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.referrerPolicy = 'no-referrer'

    img.onload = () => {
      try {
        const size = 32
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) return resolve(null)

        ctx.drawImage(img, 0, 0, size, size)
        const { data } = ctx.getImageData(0, 0, size, size)

        const pixels: { h: number; s: number; l: number }[] = []
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3]
          if (a < 128) continue
          const [h, s, l] = rgbToHsl(r, g, b)
          if (l < 15 || l > 90) continue
          if (s < 10) continue
          pixels.push({ h, s, l })
        }

        // 纯灰度/黑白封面回退
        if (pixels.length === 0) {
          return resolve({
            accent: '#8b5cf6',
            accentHover: '#7c3aed',
            accentRgb: '139, 92, 246',
            secondary: '#ec4899',
          })
        }

        // 按色相分桶，找主色
        const buckets: { h: number; s: number; l: number; count: number }[] = []
        for (const p of pixels) {
          const bucket = Math.floor(p.h / 30)
          if (!buckets[bucket]) buckets[bucket] = { h: 0, s: 0, l: 0, count: 0 }
          buckets[bucket].h += p.h
          buckets[bucket].s += p.s
          buckets[bucket].l += p.l
          buckets[bucket].count++
        }

        const dominant = buckets
          .filter(Boolean)
          .reduce((a, b) => (a.count >= b.count ? a : b))

        let avgH = dominant.h / dominant.count
        let avgS = Math.min(dominant.s / dominant.count, saturationCap)
        const avgL = dominant.l / dominant.count
        const targetL = Math.max(35, Math.min(65, (avgL + lightness) / 2))

        // 生成主色
        const mainRgb = hslToRgb(avgH, avgS, targetL)
        const accent = `#${mainRgb.r.toString(16).padStart(2, '0')}${mainRgb.g.toString(16).padStart(2, '0')}${mainRgb.b.toString(16).padStart(2, '0')}`
        const accentRgbStr = `${mainRgb.r}, ${mainRgb.g}, ${mainRgb.b}`

        // 生成辅色（色相旋转 60度，亮度微调，用于背景渐变增加层次）
        const secondaryH = (avgH + 60) % 360
        const secondaryRgb = hslToRgb(secondaryH, avgS, targetL * 0.8)
        const secondary = `#${secondaryRgb.r.toString(16).padStart(2, '0')}${secondaryRgb.g.toString(16).padStart(2, '0')}${secondaryRgb.b.toString(16).padStart(2, '0')}`

        // 主色的 hover 色（亮度降 15%）
        const hoverRgb = hslToRgb(avgH, avgS, Math.max(targetL - 15, 20))
        const accentHover = `#${hoverRgb.r.toString(16).padStart(2, '0')}${hoverRgb.g.toString(16).padStart(2, '0')}${hoverRgb.b.toString(16).padStart(2, '0')}`

        resolve({ accent, accentHover, accentRgb: accentRgbStr, secondary })
      } catch (e) {
        resolve(null)
      }
    }

    img.onerror = () => resolve(null)
    img.src = `${imageUrl}?param=100y100`
  })
}