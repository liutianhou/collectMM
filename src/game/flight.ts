export interface ParabolicFlightSpec {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  startRotation: number;
  endRotation: number;
  startScale: number;
  endScale: number;
  arcHeight: number;
  peakScaleBoost: number;
}

export interface ParabolicFlightFrame {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  shadowOffsetY: number;
  shadowScale: number;
  shadowOpacity: number;
  opacity: number;
}

/** Smooth cubic ease-out for responsive, snappy launches with gentle arrival */
export function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

/** Ease-in-out quad for graceful parabolic horizontal travel */
export function easeInOutQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

/**
 * Computes the optimal parabolic arc height and duration for a flying item
 * based on travel distance and flight kind.
 */
export function buildFlightTiming(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  kind: 'to_box' | 'to_tray' | 'drag_tuck' | 'spring_back' | 'auto_sweep',
): { durationMs: number; arcHeight: number; peakScaleBoost: number } {
  const dist = Math.hypot(endX - startX, endY - startY);

  switch (kind) {
    case 'drag_tuck':
      return {
        durationMs: Math.round(Math.max(145, Math.min(210, 130 + dist * 0.18))),
        arcHeight: Math.round(Math.max(18, Math.min(48, dist * 0.16))),
        peakScaleBoost: 0.1,
      };
    case 'spring_back':
      return {
        durationMs: Math.round(Math.max(170, Math.min(250, 155 + dist * 0.16))),
        arcHeight: Math.round(Math.max(24, Math.min(64, dist * 0.14))),
        peakScaleBoost: 0.08,
      };
    case 'to_tray':
      return {
        durationMs: Math.round(Math.max(230, Math.min(315, 200 + dist * 0.2))),
        arcHeight: Math.round(Math.max(52, Math.min(115, dist * 0.24))),
        peakScaleBoost: 0.22,
      };
    case 'auto_sweep':
      return {
        durationMs: Math.round(Math.max(240, Math.min(310, 210 + dist * 0.22))),
        arcHeight: Math.round(Math.max(46, Math.min(92, dist * 0.34))),
        peakScaleBoost: 0.25,
      };
    case 'to_box':
    default:
      return {
        durationMs: Math.round(Math.max(280, Math.min(395, 235 + dist * 0.24))),
        arcHeight: Math.round(Math.max(76, Math.min(155, dist * 0.28))),
        peakScaleBoost: 0.32,
      };
  }
}

/**
 * Evaluates a quadratic Bézier parabolic flight frame at normalized progress t in [0, 1].
 * Guarantees the midpoint arches cleanly above BOTH startY and endY with a bouncy zoom-pop
 * toward the camera and a subtle drop-shadow separation proportional to altitude.
 */
export function computeParabolicFrame(
  spec: ParabolicFlightSpec,
  rawProgress: number,
): ParabolicFlightFrame {
  const t = Math.max(0, Math.min(1, rawProgress));
  // Slight acceleration into the landing feels crisp and magnetic
  const easeT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const inv = 1 - easeT;

  // Control point sits horizontally biased slightly toward the destination & arches above the higher endpoint
  const ctrlX = spec.startX + (spec.endX - spec.startX) * 0.45;
  const ctrlY = Math.min(spec.startY, spec.endY) - spec.arcHeight;

  const x = inv * inv * spec.startX + 2 * inv * easeT * ctrlX + easeT * easeT * spec.endX;
  const y = inv * inv * spec.startY + 2 * inv * easeT * ctrlY + easeT * easeT * spec.endY;

  // Altitude factor (0 at endpoints, 1 at apex)
  const altitude = Math.sin(Math.PI * t);

  // Stay plump during ascent/apex and tuck neatly into endScale during final descent
  const shrinkEase = Math.pow(t, 2.2);
  const baseScale = spec.startScale + (spec.endScale - spec.startScale) * shrinkEase;
  const scale = baseScale + spec.peakScaleBoost * altitude;

  // Rotation unwinds toward target angle with a subtle energetic mid-air swing
  const swingDir = spec.endX >= spec.startX ? 1 : -1;
  const rotation =
    spec.startRotation +
    (spec.endRotation - spec.startRotation) * easeOutCubic(t) +
    swingDir * 12 * Math.sin(Math.PI * t);

  // Subtle drop shadow separates further as the item arcs higher
  const shadowOffsetY = 6 + altitude * 22;
  const shadowScale = Math.max(0.45, 0.9 - altitude * 0.28);
  const shadowOpacity = 0.28 - altitude * 0.1;

  // Keep full opacity through 88% of flight, then gently tuck into the box opening at the very end if shrinking
  const opacity = spec.endScale < 0.62 && t > 0.88 ? Math.max(0.25, 1 - ((t - 0.88) / 0.12) * 0.75) : 1;

  return {
    x,
    y,
    scale,
    rotation,
    shadowOffsetY,
    shadowScale,
    shadowOpacity,
    opacity,
  };
}
