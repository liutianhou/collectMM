/**
 * Subtle tactile vibration feedback patterns using the Web Vibration API (`navigator.vibrate`).
 * Designed for crisp, gentle ASMR-like decompression feedback on touch devices,
 * while gracefully no-oping on unsupported browsers or when reduced motion is enabled.
 */

export type HapticKind =
  | 'tap'
  | 'pickup'
  | 'hover'
  | 'dragSuccess'
  | 'trayLand'
  | 'boxCollect'
  | 'boxComplete'
  | 'unlock'
  | 'invalid';

export const HAPTIC_PATTERNS: Record<HapticKind, number | number[]> = {
  tap: 8,
  pickup: 10,
  hover: 6,
  dragSuccess: 15,
  trayLand: 10,
  boxCollect: 18,
  boxComplete: [22, 36, 34],
  unlock: [14, 24, 18],
  invalid: [10, 28, 10],
};

export interface HapticEnvironment {
  vibrate?: (pattern: number | number[]) => boolean;
  prefersReducedMotion?: boolean;
}

export function triggerHaptic(kind: HapticKind, env?: HapticEnvironment): boolean {
  const reducedMotion =
    env?.prefersReducedMotion ??
    (typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  if (reducedMotion) return false;

  const vibrateFn =
    env?.vibrate ??
    (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
      ? (pattern: number | number[]) => navigator.vibrate(pattern)
      : undefined);

  if (!vibrateFn) return false;

  try {
    return Boolean(vibrateFn(HAPTIC_PATTERNS[kind]));
  } catch {
    return false;
  }
}
