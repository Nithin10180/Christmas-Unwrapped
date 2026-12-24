/** Coarse device category detection only (zero fingerprinting). */

export type DeviceCategory = 'mobile' | 'tablet' | 'desktop';

export function getDeviceCategory(): DeviceCategory {
  if (typeof window === 'undefined') return 'desktop';
  const width = window.innerWidth;
  const coarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const ua = navigator.userAgent.toLowerCase();

  const isTabletUa = /ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua);
  if (isTabletUa || (coarsePointer && width >= 680 && width <= 1180)) {
    return 'tablet';
  }
  if (/mobi|iphone|ipod|android.*mobile/i.test(ua) || (coarsePointer && width < 680) || width < 600) {
    return 'mobile';
  }
  return 'desktop';
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function generateRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `spin-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}
