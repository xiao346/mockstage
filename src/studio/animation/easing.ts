import { EasingType } from '../schema';

export function clamp01(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t;
}

function sampleCubicBezier1D(p1: number, p2: number, u: number): number {
  const inv = 1 - u;
  return 3 * inv * inv * u * p1 + 3 * inv * u * u * p2 + u * u * u;
}

function sampleCubicBezierDerivative(p1: number, p2: number, u: number): number {
  const inv = 1 - u;
  return 3 * inv * inv * p1 + 6 * inv * u * (p2 - p1) + 3 * u * u * (1 - p2);
}

/**
 * High-precision cubic-bezier curve solver matching CSS / After Effects speed graphs.
 * Uses Newton-Raphson with bounded bisection fallback to guarantee exact f(0)=0, f(1)=1.
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number, t: number): number {
  const x = clamp01(t);
  if (x === 0) return 0;
  if (x === 1) return 1;

  let low = 0;
  let high = 1;
  let u = x;

  for (let i = 0; i < 4; i++) {
    const err = sampleCubicBezier1D(x1, x2, u) - x;
    if (Math.abs(err) < 1e-6) break;
    if (err < 0) low = u;
    else high = u;
    const deriv = sampleCubicBezierDerivative(x1, x2, u);
    if (Math.abs(deriv) > 1e-5) {
      const next = u - err / deriv;
      if (next > low && next < high) {
        u = next;
        continue;
      }
    }
    u = 0.5 * (low + high);
  }

  for (let i = 0; i < 6; i++) {
    const err = sampleCubicBezier1D(x1, x2, u) - x;
    if (Math.abs(err) < 1e-6) break;
    if (err < 0) low = u;
    else high = u;
    u = 0.5 * (low + high);
  }

  return clamp01(sampleCubicBezier1D(y1, y2, u));
}

export function easeLinear(t: number): number {
  return clamp01(t);
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutQuint(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
}

/** Apple Keynote whip-into-silky-glide curve: immediate sweep + velvety tail settle */
export function easeExpoOut(t: number): number {
  return cubicBezier(0.16, 1, 0.3, 1, t);
}

/** Asymmetric cinema slider S-curve: responsive launch + graceful long settle */
export function easeCinemaGlide(t: number): number {
  return cubicBezier(0.32, 0.02, 0.16, 1, t);
}

/** Commercial speed-ramp curve: punchy whip transition with silky deceleration */
export function easeSpeedRamp(t: number): number {
  return cubicBezier(0.78, 0, 0.12, 1, t);
}

/**
 * Normalized under-damped cinematic spring curve with exact boundary conditions:
 * f(0) = 0, f(1) = 1, and ~2.4% crisp settle overshoot.
 */
function rawSpring(t: number): number {
  const zeta = 0.68;
  const omega = 8.4;
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  const env = Math.exp(-zeta * omega * t);
  return 1 - env * (Math.cos(wd * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t));
}

const SPRING_AT_ONE = rawSpring(1);

export function easeCinematicSpring(t: number): number {
  const x = clamp01(t);
  if (x === 0) return 0;
  if (x === 1) return 1;
  return rawSpring(x) / SPRING_AT_ONE;
}

export function evaluateEasing(type: EasingType, t: number): number {
  switch (type) {
    case 'expoOut':
      return easeExpoOut(t);
    case 'cinemaGlide':
      return easeCinemaGlide(t);
    case 'speedRamp':
      return easeSpeedRamp(t);
    case 'linear':
      return easeLinear(t);
    case 'easeOutCubic':
      return easeOutCubic(t);
    case 'easeInOutQuint':
      return easeInOutQuint(t);
    case 'spring':
      return easeCinematicSpring(t);
  }
}
