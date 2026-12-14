import * as THREE from 'three';
import { EasingType, Keyframe } from '../schema';
import { evaluateEasing } from './easing';
import { buildRecordedCameraKeyframes, sampleTimeline } from './interpolator';
import { CINEMATIC_PRESETS } from './presets';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`Animation self-check failed: ${message}`);
  }
}

export function runAnimationSelfCheck(): void {
  const easings: EasingType[] = [
    'linear',
    'easeOutCubic',
    'easeInOutQuint',
    'spring',
    'expoOut',
    'cinemaGlide',
    'speedRamp',
  ];
  for (const e of easings) {
    const start = evaluateEasing(e, 0);
    const end = evaluateEasing(e, 1);
    assert(Math.abs(start) < 1e-6, `${e}(0) expected 0, got ${start}`);
    assert(Math.abs(end - 1) < 1e-6, `${e}(1) expected 1, got ${end}`);
    for (let i = 0; i <= 40; i++) {
      const val = evaluateEasing(e, i / 40);
      assert(Number.isFinite(val), `${e} returned non-finite at step ${i}`);
    }
  }

  for (const preset of CINEMATIC_PRESETS) {
    let prevQuat: THREE.Quaternion | null = null;
    let prevPos: THREE.Vector3 | null = null;
    const samples = 200;
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const pose = sampleTimeline(preset.keyframes, u);
      const len = pose.deviceQuat.length();
      assert(Math.abs(len - 1) < 1e-5, `${preset.id} quaternion not unit length: ${len}`);
      assert(Number.isFinite(pose.cameraRoll), `${preset.id} non-finite cameraRoll`);
      assert(
        pose.lidAngle >= 0 && pose.lidAngle <= 135,
        `${preset.id} lidAngle out of [0,135]: ${pose.lidAngle}`
      );
      if (prevQuat) {
        const dot = Math.abs(prevQuat.dot(pose.deviceQuat));
        const angleRad = 2 * Math.acos(THREE.MathUtils.clamp(dot, -1, 1));
        assert(
          angleRad < 0.25,
          `${preset.id} rotational jump too large (${angleRad.toFixed(4)} rad) at step ${i}`
        );
      }
      // Verify no mid-shot stops on continuous (non-snap-showcase) presets
      if (preset.id !== 'snap-showcase' && prevPos && u >= 0.2 && u <= 0.8) {
        const stepDist = pose.cameraPos.distanceTo(prevPos);
        assert(
          stepDist > 1e-4,
          `${preset.id} stalled mid-motion at u=${u.toFixed(2)} (stepDist=${stepDist})`
        );
      }
      prevQuat = pose.deviceQuat.clone();
      prevPos = pose.cameraPos.clone();
    }
  }

  // Gimbal-lock stress test across large dual-axis flips
  const gimbalFrames: Keyframe[] = [
    {
      id: 'g0',
      time: 0,
      cameraPos: { x: 0, y: 1, z: 6 },
      cameraTarget: { x: 0, y: 0, z: 0 },
      fov: 32,
      cameraRoll: 0,
      devicePos: { x: 0, y: 0, z: 0 },
      deviceRot: { x: 89, y: 175, z: -170 },
      lidAngle: 90,
      duoSpread: 0.5,
      easing: 'linear',
    },
    {
      id: 'g1',
      time: 1,
      cameraPos: { x: 0, y: 1, z: 6 },
      cameraTarget: { x: 0, y: 0, z: 0 },
      fov: 32,
      cameraRoll: 0,
      devicePos: { x: 0, y: 0, z: 0 },
      deviceRot: { x: -89, y: -170, z: 175 },
      lidAngle: 120,
      duoSpread: 0.5,
      easing: 'easeInOutQuint',
    },
  ];
  let prevG: THREE.Quaternion | null = null;
  for (let i = 0; i <= 120; i++) {
    const pose = sampleTimeline(gimbalFrames, i / 120);
    assert(Math.abs(pose.deviceQuat.length() - 1) < 1e-5, 'Gimbal stress non-unit quat');
    if (prevG) {
      const dot = Math.abs(prevG.dot(pose.deviceQuat));
      const angle = 2 * Math.acos(THREE.MathUtils.clamp(dot, -1, 1));
      assert(angle < 0.15, `Gimbal stress sudden flip: ${angle}`);
    }
    prevG = pose.deviceQuat.clone();
  }

  // Seamless periodic spline loop verification on Float & Breathe (position + tangent continuity)
  const floatPreset = CINEMATIC_PRESETS.find((p) => p.id === 'float-breathe');
  assert(Boolean(floatPreset), 'float-breathe preset missing');
  if (floatPreset) {
    const p0 = sampleTimeline(floatPreset.keyframes, 0);
    const p1 = sampleTimeline(floatPreset.keyframes, 1);
    assert(p0.cameraPos.distanceTo(p1.cameraPos) < 1e-4, 'float-breathe cameraPos does not loop');
    assert(Math.abs(p0.lidAngle - p1.lidAngle) < 1e-4, 'float-breathe lidAngle does not loop');
    assert(
      Math.abs(Math.abs(p0.deviceQuat.dot(p1.deviceQuat)) - 1) < 1e-5,
      'float-breathe quaternion does not loop'
    );

    const eps = 0.001;
    const pStartPlus = sampleTimeline(floatPreset.keyframes, eps);
    const pEndMinus = sampleTimeline(floatPreset.keyframes, 1 - eps);
    const velStart = pStartPlus.cameraPos.clone().sub(p0.cameraPos).divideScalar(eps);
    const velEnd = p1.cameraPos.clone().sub(pEndMinus.cameraPos).divideScalar(eps);
    assert(
      velStart.distanceTo(velEnd) < 0.15,
      `float-breathe tangent velocity discontinuous at loop seam: ${velStart.distanceTo(velEnd)}`
    );
  }

  // Compiled WeakMap cache stress check (1000 samples complete with finite values)
  const keynote = CINEMATIC_PRESETS[0];
  for (let i = 0; i <= 1000; i++) {
    const pose = sampleTimeline(keynote.keyframes, i / 1000);
    assert(Number.isFinite(pose.cameraPos.x), 'Cached timeline sample returned non-finite cameraPos');
    assert(Number.isFinite(pose.fov), 'Cached timeline sample returned non-finite fov');
  }

  // Recorded custom camera trajectory check: close-up zoom (z=1.4), pause, orbit (-2 -> +2), zoom out (z=6.0)
  const recordedSamples = [
    { time: 0.0, cameraPos: { x: 0, y: 0.4, z: 4.5 }, cameraTarget: { x: 0, y: -0.1, z: 0 }, fov: 30 },
    { time: 0.1, cameraPos: { x: -0.4, y: 0.35, z: 2.8 }, cameraTarget: { x: 0, y: -0.1, z: 0 }, fov: 30 },
    { time: 0.2, cameraPos: { x: -0.8, y: 0.3, z: 1.4 }, cameraTarget: { x: 0, y: -0.1, z: 0 }, fov: 30 },
    { time: 0.3, cameraPos: { x: -0.8, y: 0.3, z: 1.4 }, cameraTarget: { x: 0, y: -0.1, z: 0 }, fov: 30 },
    { time: 0.4, cameraPos: { x: -1.4, y: 0.3, z: 1.4 }, cameraTarget: { x: 0, y: -0.1, z: 0 }, fov: 30 },
    { time: 0.5, cameraPos: { x: -2.0, y: 0.35, z: 1.6 }, cameraTarget: { x: 0, y: -0.1, z: 0 }, fov: 30 },
    { time: 0.6, cameraPos: { x: -0.6, y: 0.4, z: 1.8 }, cameraTarget: { x: 0, y: -0.1, z: 0 }, fov: 30 },
    { time: 0.7, cameraPos: { x: 1.0, y: 0.45, z: 2.0 }, cameraTarget: { x: 0, y: -0.1, z: 0 }, fov: 30 },
    { time: 0.8, cameraPos: { x: 2.0, y: 0.5, z: 3.2 }, cameraTarget: { x: 0, y: -0.1, z: 0 }, fov: 30 },
    { time: 0.9, cameraPos: { x: 1.2, y: 0.5, z: 4.8 }, cameraTarget: { x: 0, y: -0.1, z: 0 }, fov: 30 },
    { time: 1.0, cameraPos: { x: 0, y: 0.5, z: 6.0 }, cameraTarget: { x: 0, y: -0.1, z: 0 }, fov: 30 },
  ];
  const recKfs = buildRecordedCameraKeyframes(recordedSamples);
  assert(recKfs.length >= 4, `Expected >=4 recorded keyframes, got ${recKfs.length}`);
  let minRecZ = Infinity;
  let maxRecZ = -Infinity;
  for (let i = 0; i <= 100; i++) {
    const p = sampleTimeline(recKfs, i / 100);
    assert(Number.isFinite(p.cameraPos.z), 'Recorded path sample non-finite');
    assert(Math.abs(p.deviceQuat.length() - 1) < 1e-5, 'Recorded path non-unit quaternion');
    if (p.cameraPos.z < minRecZ) minRecZ = p.cameraPos.z;
    if (p.cameraPos.z > maxRecZ) maxRecZ = p.cameraPos.z;
  }
  assert(minRecZ < 1.65, `Recorded close-up zoom not preserved: minZ=${minRecZ.toFixed(3)}`);
  assert(maxRecZ > 5.8, `Recorded wide zoom-out not preserved: maxZ=${maxRecZ.toFixed(3)}`);
}

runAnimationSelfCheck();
console.log(
  `[MockStage] Animation self-check PASSED: 7 easings, ${CINEMATIC_PRESETS.length} presets + recorded custom path smoothing, gimbal-lock stress test.`
);
