import * as THREE from 'three';
import { EulerDeg, Keyframe, PoseState, Vec3Tuple } from '../schema';
import { clamp01, evaluateEasing } from './easing';

const DEG2RAD = Math.PI / 180;

export function eulerDegToQuat(rot: EulerDeg, out = new THREE.Quaternion()): THREE.Quaternion {
  const euler = new THREE.Euler(
    rot.x * DEG2RAD,
    rot.y * DEG2RAD,
    rot.z * DEG2RAD,
    'YXZ'
  );
  return out.setFromEuler(euler).normalize();
}

export function quatToEulerDeg(q: THREE.Quaternion): EulerDeg {
  const euler = new THREE.Euler().setFromQuaternion(q, 'YXZ');
  return {
    x: Number((euler.x / DEG2RAD).toFixed(2)),
    y: Number((euler.y / DEG2RAD).toFixed(2)),
    z: Number((euler.z / DEG2RAD).toFixed(2)),
  };
}

function makeDefaultPose(): PoseState {
  return {
    cameraPos: new THREE.Vector3(0, 0.54, 4.55),
    cameraTarget: new THREE.Vector3(0, -0.06, -0.25),
    fov: 30,
    cameraRoll: 0,
    devicePos: new THREE.Vector3(0, 0, 0),
    deviceQuat: new THREE.Quaternion(),
    lidAngle: 108,
    duoSpread: 0.45,
  };
}

export function sortKeyframes(keyframes: readonly Keyframe[]): Keyframe[] {
  return [...keyframes].sort((a, b) => a.time - b.time);
}

function vec3DistSq(a: Vec3Tuple, b: Vec3Tuple): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}

function toVec3(v: Vec3Tuple): THREE.Vector3 {
  return new THREE.Vector3(v.x, v.y, v.z);
}

function isPeriodicLoop(sorted: readonly Keyframe[]): boolean {
  if (sorted.length < 3) return false;
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  return (
    vec3DistSq(first.cameraPos, last.cameraPos) < 1e-6 &&
    vec3DistSq(first.cameraTarget, last.cameraTarget) < 1e-6 &&
    vec3DistSq(first.devicePos, last.devicePos) < 1e-6 &&
    Math.abs(first.lidAngle - last.lidAngle) < 1e-3
  );
}

function isTimedRecordedPath(sorted: readonly Keyframe[], closed: boolean): boolean {
  if (closed || sorted.length < 3) return false;
  return sorted.every((k) => k.easing === 'linear');
}

function isContinuousFlow(sorted: readonly Keyframe[]): boolean {
  if (sorted.length < 3) return false;
  for (let i = 1; i < sorted.length - 1; i++) {
    if (sorted[i].easing !== 'linear') {
      return false;
    }
  }
  const tail = sorted[sorted.length - 1].easing;
  return tail !== 'spring' && tail !== 'speedRamp';
}

type ArcSampler =
  | { kind: 'const'; v: THREE.Vector3 }
  | { kind: 'line'; a: THREE.Vector3; b: THREE.Vector3 }
  | { kind: 'curve'; curve: THREE.CatmullRomCurve3 };

function buildArcSampler(points: THREE.Vector3[], closed: boolean): ArcSampler {
  const deduped: THREE.Vector3[] = [];
  for (const pt of points) {
    if (deduped.length === 0 || deduped[deduped.length - 1].distanceToSquared(pt) > 1e-8) {
      deduped.push(pt);
    }
  }
  if (deduped.length === 0) return { kind: 'const', v: new THREE.Vector3() };
  if (deduped.length === 1) return { kind: 'const', v: deduped[0] };
  if (deduped.length === 2) {
    return { kind: 'line', a: deduped[0], b: deduped[1] };
  }
  const curve = new THREE.CatmullRomCurve3(deduped, closed, 'centripetal');
  curve.arcLengthDivisions = 240;
  // Precompute arc-length lookup table once at compile time so playback is allocation-free
  curve.getLengths();
  return { kind: 'curve', curve };
}

function evalArcSampler(sampler: ArcSampler, s: number, out = new THREE.Vector3()): THREE.Vector3 {
  const u = clamp01(s);
  switch (sampler.kind) {
    case 'const':
      return out.copy(sampler.v);
    case 'line':
      return out.lerpVectors(sampler.a, sampler.b, u);
    case 'curve':
      return sampler.curve.getPointAt(u, out);
  }
}

function getSplineScalarAt(values: readonly number[], closed: boolean, idx: number): number {
  const n = values.length;
  if (closed) {
    const wrapped = ((idx % n) + n) % n;
    return values[wrapped];
  }
  if (idx < 0) return 2 * values[0] - values[1];
  if (idx >= n) return 2 * values[n - 1] - values[n - 2];
  return values[idx];
}

function sampleScalarCatmullRom(
  values: readonly number[],
  closed: boolean,
  segIdx: number,
  u: number
): number {
  if (values.length === 0) return 0;
  if (values.length === 1) return values[0];
  if (values.length === 2) {
    return THREE.MathUtils.lerp(values[0], values[1], u);
  }

  const p0 = getSplineScalarAt(values, closed, segIdx - 1);
  const p1 = getSplineScalarAt(values, closed, segIdx);
  const p2 = getSplineScalarAt(values, closed, segIdx + 1);
  const p3 = getSplineScalarAt(values, closed, segIdx + 2);

  const u2 = u * u;
  const u3 = u2 * u;
  const w0 = -0.5 * u + u2 - 0.5 * u3;
  const w1 = 1 - 2.5 * u2 + 1.5 * u3;
  const w2 = 0.5 * u + 2 * u2 - 1.5 * u3;
  const w3 = -0.5 * u2 + 0.5 * u3;
  return w0 * p0 + w1 * p1 + w2 * p2 + w3 * p3;
}

function getSplineVec3At(pts: readonly THREE.Vector3[], closed: boolean, idx: number, out: THREE.Vector3): THREE.Vector3 {
  const n = pts.length;
  if (closed) {
    const wrapped = ((idx % n) + n) % n;
    return out.copy(pts[wrapped]);
  }
  if (idx < 0) {
    return out.copy(pts[0]).multiplyScalar(2).sub(pts[1]);
  }
  if (idx >= n) {
    return out.copy(pts[n - 1]).multiplyScalar(2).sub(pts[n - 2]);
  }
  return out.copy(pts[idx]);
}

const _v0 = new THREE.Vector3();
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();

function sampleVec3CatmullRom(
  pts: readonly THREE.Vector3[],
  closed: boolean,
  segIdx: number,
  u: number,
  out = new THREE.Vector3()
): THREE.Vector3 {
  if (pts.length === 0) return out.set(0, 0, 0);
  if (pts.length === 1) return out.copy(pts[0]);
  if (pts.length === 2 || u < 0 || u > 1) {
    const a = pts[Math.min(segIdx, pts.length - 1)];
    const b = pts[Math.min(segIdx + 1, pts.length - 1)];
    return out.lerpVectors(a, b, u);
  }

  getSplineVec3At(pts, closed, segIdx - 1, _v0);
  getSplineVec3At(pts, closed, segIdx, _v1);
  getSplineVec3At(pts, closed, segIdx + 1, _v2);
  getSplineVec3At(pts, closed, segIdx + 2, _v3);

  const u2 = u * u;
  const u3 = u2 * u;
  const w0 = -0.5 * u + u2 - 0.5 * u3;
  const w1 = 1 - 2.5 * u2 + 1.5 * u3;
  const w2 = 0.5 * u + 2 * u2 - 1.5 * u3;
  const w3 = -0.5 * u2 + 0.5 * u3;

  return out.set(
    w0 * _v0.x + w1 * _v1.x + w2 * _v2.x + w3 * _v3.x,
    w0 * _v0.y + w1 * _v1.y + w2 * _v2.y + w3 * _v3.y,
    w0 * _v0.z + w1 * _v1.z + w2 * _v2.z + w3 * _v3.z
  );
}

const _q0 = new THREE.Quaternion();
const _q1 = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _q3 = new THREE.Quaternion();

function getAlignedQuatAt(
  quats: readonly THREE.Quaternion[],
  closed: boolean,
  idx: number,
  ref: THREE.Quaternion,
  out: THREE.Quaternion
): THREE.Quaternion {
  const n = quats.length;
  let srcIdx: number;
  if (closed) {
    srcIdx = ((idx % n) + n) % n;
    out.copy(quats[srcIdx]);
  } else {
    srcIdx = Math.max(0, Math.min(n - 1, idx));
    out.copy(quats[srcIdx]);
  }
  if (out.dot(ref) < 0) {
    out.set(-out.x, -out.y, -out.z, -out.w);
  }
  return out;
}

function sampleQuatCatmullRom(
  quats: readonly THREE.Quaternion[],
  closed: boolean,
  segIdx: number,
  u: number,
  out = new THREE.Quaternion()
): THREE.Quaternion {
  const n = quats.length;
  if (n === 0) return out.identity();
  if (n === 1) return out.copy(quats[0]);
  if (n === 2) {
    _q0.copy(quats[0]);
    _q1.copy(quats[1]);
    if (_q0.dot(_q1) < 0) _q1.set(-_q1.x, -_q1.y, -_q1.z, -_q1.w);
    return out.slerpQuaternions(_q0, _q1, clamp01(u)).normalize();
  }

  const refIdx = closed ? ((segIdx % n) + n) % n : Math.max(0, Math.min(n - 1, segIdx));
  _q1.copy(quats[refIdx]);
  getAlignedQuatAt(quats, closed, segIdx - 1, _q1, _q0);
  getAlignedQuatAt(quats, closed, segIdx + 1, _q1, _q2);
  getAlignedQuatAt(quats, closed, segIdx + 2, _q2, _q3);

  const u2 = u * u;
  const u3 = u2 * u;
  const w0 = -0.5 * u + u2 - 0.5 * u3;
  const w1 = 1 - 2.5 * u2 + 1.5 * u3;
  const w2 = 0.5 * u + 2 * u2 - 1.5 * u3;
  const w3 = -0.5 * u2 + 0.5 * u3;

  out.set(
    w0 * _q0.x + w1 * _q1.x + w2 * _q2.x + w3 * _q3.x,
    w0 * _q0.y + w1 * _q1.y + w2 * _q2.y + w3 * _q3.y,
    w0 * _q0.z + w1 * _q1.z + w2 * _q2.z + w3 * _q3.z,
    w0 * _q0.w + w1 * _q1.w + w2 * _q2.w + w3 * _q3.w
  );
  if (out.lengthSq() < 1e-8) {
    return out.slerpQuaternions(_q1, _q2, clamp01(u)).normalize();
  }
  return out.normalize();
}

interface CompiledTimeline {
  sorted: Keyframe[];
  timedRecorded: boolean;
  continuous: boolean;
  closed: boolean;
  cameraPts: THREE.Vector3[];
  targetPts: THREE.Vector3[];
  devicePts: THREE.Vector3[];
  cameraArc: ArcSampler;
  targetArc: ArcSampler;
  deviceArc: ArcSampler;
  quats: THREE.Quaternion[];
  ringQuats: THREE.Quaternion[];
  fovs: number[];
  rolls: number[];
  lids: number[];
  spreads: number[];
  ringFovs: number[];
  ringRolls: number[];
  ringLids: number[];
  ringSpreads: number[];
}

const timelineCache = new WeakMap<readonly Keyframe[], CompiledTimeline>();

function compileTimeline(keyframes: readonly Keyframe[]): CompiledTimeline {
  const cached = timelineCache.get(keyframes);
  if (cached) return cached;

  const sorted = sortKeyframes(keyframes);
  const closed = isPeriodicLoop(sorted);
  const timedRecorded = isTimedRecordedPath(sorted, closed);
  const continuous = !timedRecorded && isContinuousFlow(sorted);

  const allCamPts = sorted.map((k) => toVec3(k.cameraPos));
  const allTgtPts = sorted.map((k) => toVec3(k.cameraTarget));
  const allDevPts = sorted.map((k) => toVec3(k.devicePos));

  const ringCount = closed ? sorted.length - 1 : sorted.length;
  const ringCamPts = allCamPts.slice(0, ringCount);
  const ringTgtPts = allTgtPts.slice(0, ringCount);
  const ringDevPts = allDevPts.slice(0, ringCount);

  const quats: THREE.Quaternion[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const q = eulerDegToQuat(sorted[i].deviceRot);
    if (i > 0 && quats[i - 1].dot(q) < 0) {
      q.set(-q.x, -q.y, -q.z, -q.w);
    }
    quats.push(q);
  }
  const ringQuats = quats.slice(0, ringCount);

  const fovs = sorted.map((k) => k.fov);
  const rolls = sorted.map((k) => k.cameraRoll ?? 0);
  const lids = sorted.map((k) => k.lidAngle);
  const spreads = sorted.map((k) => k.duoSpread);

  const compiled: CompiledTimeline = {
    sorted,
    timedRecorded,
    continuous,
    closed,
    cameraPts: allCamPts,
    targetPts: allTgtPts,
    devicePts: allDevPts,
    cameraArc: buildArcSampler(ringCamPts, closed),
    targetArc: buildArcSampler(ringTgtPts, closed),
    deviceArc: buildArcSampler(ringDevPts, closed),
    quats,
    ringQuats,
    fovs,
    rolls,
    lids,
    spreads,
    ringFovs: fovs.slice(0, ringCount),
    ringRolls: rolls.slice(0, ringCount),
    ringLids: lids.slice(0, ringCount),
    ringSpreads: spreads.slice(0, ringCount),
  };

  timelineCache.set(keyframes, compiled);
  return compiled;
}

function findSegmentAtProgress(
  sorted: readonly Keyframe[],
  progress: number
): { segIdx: number; k0: Keyframe; k1: Keyframe; localU: number } {
  const p = clamp01(progress);
  const lastIdx = sorted.length - 1;
  const last = sorted[lastIdx];
  if (p <= sorted[0].time) {
    return { segIdx: 0, k0: sorted[0], k1: sorted[1] ?? sorted[0], localU: 0 };
  }
  if (p >= last.time) {
    const prevIdx = Math.max(0, lastIdx - 1);
    return { segIdx: prevIdx, k0: sorted[prevIdx], k1: last, localU: 1 };
  }
  for (let i = 0; i < lastIdx; i++) {
    if (p >= sorted[i].time && p <= sorted[i + 1].time) {
      const k0 = sorted[i];
      const k1 = sorted[i + 1];
      const span = Math.max(1e-6, k1.time - k0.time);
      return { segIdx: i, k0, k1, localU: clamp01((p - k0.time) / span) };
    }
  }
  const prevIdx = Math.max(0, lastIdx - 1);
  return { segIdx: prevIdx, k0: sorted[prevIdx], k1: last, localU: 1 };
}

/**
 * Samples timeline at normalized time t in [0, 1].
 * Uses WeakMap-compiled curves & pre-aligned quaternions for zero-allocation 60fps playback.
 * - Continuous timelines evaluate a single global cinema curve + full C1/C2 spline channels.
 * - Segmented timelines preserve punchy editor speed-ramps while curving trajectories cleanly.
 */
export function sampleTimeline(keyframes: readonly Keyframe[], normalizedTime: number): PoseState {
  if (keyframes.length === 0) {
    return makeDefaultPose();
  }

  const compiled = compileTimeline(keyframes);
  const { sorted, timedRecorded, continuous, closed } = compiled;
  const t = clamp01(normalizedTime);

  if (sorted.length === 1 || t <= sorted[0].time) {
    const k = sorted[0];
    return {
      cameraPos: compiled.cameraPts[0].clone(),
      cameraTarget: compiled.targetPts[0].clone(),
      fov: k.fov,
      cameraRoll: k.cameraRoll ?? 0,
      devicePos: compiled.devicePts[0].clone(),
      deviceQuat: compiled.quats[0].clone(),
      lidAngle: THREE.MathUtils.clamp(k.lidAngle, 0, 135),
      duoSpread: THREE.MathUtils.clamp(k.duoSpread, 0, 1),
    };
  }

  const lastIdx = sorted.length - 1;
  const last = sorted[lastIdx];
  if (t >= last.time) {
    return {
      cameraPos: compiled.cameraPts[lastIdx].clone(),
      cameraTarget: compiled.targetPts[lastIdx].clone(),
      fov: last.fov,
      cameraRoll: last.cameraRoll ?? 0,
      devicePos: compiled.devicePts[lastIdx].clone(),
      deviceQuat: compiled.quats[lastIdx].clone(),
      lidAngle: THREE.MathUtils.clamp(last.lidAngle, 0, 135),
      duoSpread: THREE.MathUtils.clamp(last.duoSpread, 0, 1),
    };
  }

  if (timedRecorded) {
    const { segIdx, localU } = findSegmentAtProgress(sorted, t);
    const cameraPos = sampleVec3CatmullRom(compiled.cameraPts, false, segIdx, localU);
    const cameraTarget = sampleVec3CatmullRom(compiled.targetPts, false, segIdx, localU);
    const devicePos = sampleVec3CatmullRom(compiled.devicePts, false, segIdx, localU);
    const deviceQuat = sampleQuatCatmullRom(compiled.quats, false, segIdx, localU);

    return {
      cameraPos,
      cameraTarget,
      fov: sampleScalarCatmullRom(compiled.fovs, false, segIdx, localU),
      cameraRoll: sampleScalarCatmullRom(compiled.rolls, false, segIdx, localU),
      devicePos,
      deviceQuat,
      lidAngle: THREE.MathUtils.clamp(
        sampleScalarCatmullRom(compiled.lids, false, segIdx, localU),
        0,
        135
      ),
      duoSpread: THREE.MathUtils.clamp(
        sampleScalarCatmullRom(compiled.spreads, false, segIdx, localU),
        0,
        1
      ),
    };
  }

  if (continuous) {
    const s = clamp01(evaluateEasing(last.easing, t));

    const cameraPos = evalArcSampler(compiled.cameraArc, s);
    const cameraTarget = evalArcSampler(compiled.targetArc, s);
    const devicePos = evalArcSampler(compiled.deviceArc, s);

    const { segIdx, localU } = findSegmentAtProgress(sorted, s);
    const fovs = closed ? compiled.ringFovs : compiled.fovs;
    const rolls = closed ? compiled.ringRolls : compiled.rolls;
    const lids = closed ? compiled.ringLids : compiled.lids;
    const spreads = closed ? compiled.ringSpreads : compiled.spreads;
    const quats = closed ? compiled.ringQuats : compiled.quats;

    const deviceQuat = sampleQuatCatmullRom(quats, closed, segIdx, localU);

    return {
      cameraPos,
      cameraTarget,
      fov: sampleScalarCatmullRom(fovs, closed, segIdx, localU),
      cameraRoll: sampleScalarCatmullRom(rolls, closed, segIdx, localU),
      devicePos,
      deviceQuat,
      lidAngle: THREE.MathUtils.clamp(sampleScalarCatmullRom(lids, closed, segIdx, localU), 0, 135),
      duoSpread: THREE.MathUtils.clamp(
        sampleScalarCatmullRom(spreads, closed, segIdx, localU),
        0,
        1
      ),
    };
  }

  // Segmented beat-cut / speed-ramp mode with smooth curved spatial trajectories
  const { segIdx, k0, k1, localU } = findSegmentAtProgress(sorted, t);
  const eased = evaluateEasing(k1.easing, localU);
  const slerpT = THREE.MathUtils.clamp(eased, -0.05, 1.05);

  const cameraPos = sampleVec3CatmullRom(compiled.cameraPts, false, segIdx, eased);
  const cameraTarget = sampleVec3CatmullRom(compiled.targetPts, false, segIdx, eased);
  const devicePos = sampleVec3CatmullRom(compiled.devicePts, false, segIdx, eased);

  const q0 = compiled.quats[segIdx];
  const q1 = compiled.quats[Math.min(segIdx + 1, compiled.quats.length - 1)];
  const deviceQuat = new THREE.Quaternion().slerpQuaternions(q0, q1, slerpT).normalize();

  return {
    cameraPos,
    cameraTarget,
    fov: THREE.MathUtils.lerp(k0.fov, k1.fov, eased),
    cameraRoll: THREE.MathUtils.lerp(k0.cameraRoll ?? 0, k1.cameraRoll ?? 0, eased),
    devicePos,
    deviceQuat,
    lidAngle: THREE.MathUtils.clamp(THREE.MathUtils.lerp(k0.lidAngle, k1.lidAngle, eased), 0, 135),
    duoSpread: THREE.MathUtils.clamp(THREE.MathUtils.lerp(k0.duoSpread, k1.duoSpread, eased), 0, 1),
  };
}

export interface RecordedCameraSample {
  time: number;
  cameraPos: Vec3Tuple;
  cameraTarget: Vec3Tuple;
  fov: number;
}

function lerpVec3Tuple(a: Vec3Tuple, b: Vec3Tuple, u: number): Vec3Tuple {
  return {
    x: a.x + (b.x - a.x) * u,
    y: a.y + (b.y - a.y) * u,
    z: a.z + (b.z - a.z) * u,
  };
}

function smoothVec3Pass(pts: Vec3Tuple[]): Vec3Tuple[] {
  if (pts.length < 3) return pts.map((p) => ({ ...p }));
  const next: Vec3Tuple[] = [{ ...pts[0] }];
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const nxt = pts[i + 1];
    next.push({
      x: 0.2 * prev.x + 0.6 * curr.x + 0.2 * nxt.x,
      y: 0.2 * prev.y + 0.6 * curr.y + 0.2 * nxt.y,
      z: 0.2 * prev.z + 0.6 * curr.z + 0.2 * nxt.z,
    });
  }
  next.push({ ...pts[pts.length - 1] });
  return next;
}

/**
 * Converts live recorded camera drag/zoom samples into clean, gimbal-smoothed keyframes
 * preserving exact user timing (pauses, close-up zooms, fast rotations).
 */
export function buildRecordedCameraKeyframes(
  rawSamples: readonly RecordedCameraSample[],
  base?: {
    devicePos?: Vec3Tuple;
    deviceRot?: EulerDeg;
    lidAngle?: number;
    duoSpread?: number;
  }
): Keyframe[] {
  const stamp = Date.now();
  const devicePos = base?.devicePos ? { ...base.devicePos } : { x: 0, y: 0, z: 0 };
  const deviceRot = base?.deviceRot ? { ...base.deviceRot } : { x: 0, y: 0, z: 0 };
  const lidAngle = THREE.MathUtils.clamp(base?.lidAngle ?? 108, 0, 135);
  const duoSpread = THREE.MathUtils.clamp(base?.duoSpread ?? 0.55, 0, 1);

  if (rawSamples.length === 0) {
    return [
      {
        id: `rec-${stamp}-0`,
        time: 0,
        cameraPos: { x: 0, y: 0.48, z: 4.55 },
        cameraTarget: { x: 0, y: -0.14, z: -0.15 },
        fov: 30,
        cameraRoll: 0,
        devicePos: { ...devicePos },
        deviceRot: { ...deviceRot },
        lidAngle,
        duoSpread,
        easing: 'linear',
      },
      {
        id: `rec-${stamp}-1`,
        time: 1,
        cameraPos: { x: 0, y: 0.48, z: 4.55 },
        cameraTarget: { x: 0, y: -0.14, z: -0.15 },
        fov: 30,
        cameraRoll: 0,
        devicePos: { ...devicePos },
        deviceRot: { ...deviceRot },
        lidAngle,
        duoSpread,
        easing: 'linear',
      },
    ];
  }

  const sorted = [...rawSamples].sort((a, b) => a.time - b.time);
  const tMin = sorted[0].time;
  const tMax = sorted[sorted.length - 1].time;
  const span = Math.max(1e-5, tMax - tMin);
  const normalized = sorted.map((s) => ({
    time: sorted.length === 1 ? 0 : (s.time - tMin) / span,
    cameraPos: { ...s.cameraPos },
    cameraTarget: { ...s.cameraTarget },
    fov: s.fov,
  }));

  if (normalized.length === 1) {
    normalized.push({ ...normalized[0], time: 1 });
  }

  // Resample up to 20 evenly spaced keyframes along normalized recording time
  const targetCount = Math.min(20, Math.max(2, normalized.length));
  const resampledPos: Vec3Tuple[] = [];
  const resampledTgt: Vec3Tuple[] = [];
  const resampledFov: number[] = [];
  const resampledTimes: number[] = [];

  for (let i = 0; i < targetCount; i++) {
    const u = i / (targetCount - 1);
    resampledTimes.push(Number(u.toFixed(4)));

    let idx = 0;
    while (idx < normalized.length - 2 && normalized[idx + 1].time < u) {
      idx++;
    }
    const a = normalized[idx];
    const b = normalized[Math.min(idx + 1, normalized.length - 1)];
    const segSpan = Math.max(1e-6, b.time - a.time);
    const frac = clamp01((u - a.time) / segSpan);

    resampledPos.push(lerpVec3Tuple(a.cameraPos, b.cameraPos, frac));
    resampledTgt.push(lerpVec3Tuple(a.cameraTarget, b.cameraTarget, frac));
    resampledFov.push(THREE.MathUtils.lerp(a.fov, b.fov, frac));
  }

  // Two-pass [0.2, 0.6, 0.2] Gaussian gimbal smoothing on intermediate positions & targets
  const smoothPos = smoothVec3Pass(smoothVec3Pass(resampledPos));
  const smoothTgt = smoothVec3Pass(smoothVec3Pass(resampledTgt));

  return resampledTimes.map((time, idx) => ({
    id: `rec-${stamp}-${idx}`,
    time,
    cameraPos: {
      x: Number(smoothPos[idx].x.toFixed(4)),
      y: Number(smoothPos[idx].y.toFixed(4)),
      z: Number(smoothPos[idx].z.toFixed(4)),
    },
    cameraTarget: {
      x: Number(smoothTgt[idx].x.toFixed(4)),
      y: Number(smoothTgt[idx].y.toFixed(4)),
      z: Number(smoothTgt[idx].z.toFixed(4)),
    },
    fov: Number(resampledFov[idx].toFixed(2)),
    cameraRoll: 0,
    devicePos: { ...devicePos },
    deviceRot: { ...deviceRot },
    lidAngle,
    duoSpread,
    easing: 'linear',
  }));
}
