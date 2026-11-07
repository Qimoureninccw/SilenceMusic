import { create } from 'zustand'

interface BgState {
  speed: number
  blur: number
  opacity: number
  scale: number
  
  setBgOption: (key: 'speed' | 'blur' | 'opacity' | 'scale', value: number) => void
  resetBg: () => void
}

const DEFAULTS = { speed: 20, blur: 40, opacity: 0.7, scale: 1 }
const PREFIX = 'sm_bg_'

function load(key: string) {
  const v = localStorage.getItem(PREFIX + key)
  return v ? Number(v) : DEFAULTS[key as keyof typeof DEFAULTS]
}

export const useBgStore = create<BgState>((set) => ({
  speed: load('speed'),
  blur: load('blur'),
  opacity: load('opacity'),
  scale: load('scale'),

  setBgOption: (key, value) => {
    set({ [key]: value } as any)
    localStorage.setItem(PREFIX + key, String(value))
  },

  resetBg: () => {
    set(DEFAULTS)
    Object.entries(DEFAULTS).forEach(([k, v]) => {
      localStorage.setItem(PREFIX + k, String(v))
    })
  }
}))