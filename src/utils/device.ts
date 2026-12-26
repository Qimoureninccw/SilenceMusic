// src/utils/device.ts
export type DeviceKind = 'phone' | 'tablet' | 'desktop'
export type YpppParam = 'pc' | 'pe'
export type UapisType = 'pc' | 'mb'

declare global {
  interface Window {
    __DEVICE_KIND__?: DeviceKind
    __YPPP_PARAM__?: YpppParam
    __UAPIS_TYPE__?: UapisType
  }
}

function detectKind(): DeviceKind {
  if (typeof window === 'undefined') return 'desktop'
  const ua = navigator.userAgent || ''
  const isPhoneUA = /iPhone|iPod|Android.*Mobile|Windows Phone|BlackBerry|Opera Mini/i.test(ua)
  const isTabletUA = /iPad|Android(?!.*Mobile)|Tablet|PlayBook|Silk|Fold/i.test(ua)
  const isTouch = (navigator.maxTouchPoints ?? 0) > 1
  const width = window.innerWidth
  const shortSide = Math.min(window.innerWidth, window.innerHeight)

  // 折叠屏展开 / 平板：触摸 + 短边较大
  if (isTabletUA) return 'tablet'
  if (isTouch && shortSide >= 600) return 'tablet'
  if (isPhoneUA) return 'phone'
  // 窄屏但非手机 UA（比如桌面缩小窗口）：按桌面处理，避免误判
  if (width < 768 && isTouch) return 'phone'
  return 'desktop'
}

export function initDeviceType(): DeviceKind {
  const kind = detectKind()
  window.__DEVICE_KIND__ = kind
  window.__YPPP_PARAM__ = kind === 'phone' ? 'pe' : 'pc'
  window.__UAPIS_TYPE__ = kind === 'phone' ? 'mb' : 'pc'
  try {
    document.documentElement.dataset.device = kind
  } catch {}
  return kind
}

export function getDeviceKind(): DeviceKind {
  if (typeof window === 'undefined') return 'desktop'
  if (window.__DEVICE_KIND__) return window.__DEVICE_KIND__
  return initDeviceType()
}

export function getYpppParam(): YpppParam {
  if (typeof window === 'undefined') return 'pc'
  if (window.__YPPP_PARAM__) return window.__YPPP_PARAM__
  initDeviceType()
  return window.__YPPP_PARAM__ ?? 'pc'
}

export function getUapisType(): UapisType {
  if (typeof window === 'undefined') return 'pc'
  if (window.__UAPIS_TYPE__) return window.__UAPIS_TYPE__
  initDeviceType()
  return window.__UAPIS_TYPE__ ?? 'pc'
}