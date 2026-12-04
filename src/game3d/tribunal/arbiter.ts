// THE ARBITER OF MEASURES: the Universe's representative. It is not a person. It is a colossal measuring instrument that
// watches: a faceted glowing eye with a slit pupil, five gimbal rings turning on different axes, a ring of tick marks like
// the edge of a ruler, and a pair of giant dividers (a compass) whose points hover just above the Earth, measuring it.

import { CreateIcoSphere } from '@babylonjs/core/Meshes/Builders/icoSphereBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import { toColor3, COLORS, type TribunalMaterials } from './materials';
import { scaleRgb } from '../palette';
import { box, copyOf, hide, makeStatic } from './build';
import { ARBITER_CENTER, ARBITER_OUTER_RADIUS, EARTH_CENTER, EARTH_RADIUS } from './layout';

export interface ArbiterBuild {
  /** Everything the player can look at to "face the Arbiter". */
  pickables: AbstractMesh[];
  /** Turn the rings and pulse the eye. `speaking` makes it brighter and faster. */
  update(dt: number, speaking: boolean): void;
}

interface RingSpec {
  diameter: number;
  thickness: number;
  tiltX: number;
  tiltZ: number;
  speed: number; // radians per second
  material: 'copper' | 'patina';
}

// Ring sizes are fractions of the outer ring, so the whole instrument scales with ARBITER_OUTER_RADIUS.
const OUTER_DIAMETER = (ARBITER_OUTER_RADIUS - 0.08) * 2;
const RINGS: readonly RingSpec[] = [
  { diameter: OUTER_DIAMETER * 0.45, thickness: 0.1, tiltX: 0, tiltZ: 0, speed: 0.35, material: 'copper' },
  { diameter: OUTER_DIAMETER * 0.64, thickness: 0.11, tiltX: 1.0, tiltZ: 0, speed: -0.25, material: 'patina' },
  { diameter: OUTER_DIAMETER * 0.82, thickness: 0.12, tiltX: 0.2, tiltZ: 0.6, speed: 0.2, material: 'copper' },
  { diameter: OUTER_DIAMETER * 0.91, thickness: 0.14, tiltX: -0.7, tiltZ: 0.3, speed: -0.15, material: 'patina' },
  { diameter: OUTER_DIAMETER, thickness: 0.17, tiltX: 1.25, tiltZ: 0, speed: 0.1, material: 'copper' },
];

export function buildArbiter(scene: Scene, m: TribunalMaterials): ArbiterBuild {
  const root = new TransformNode('arbiter', scene);
  root.position.set(ARBITER_CENTER.x, ARBITER_CENTER.y, ARBITER_CENTER.z);
  const pickables: AbstractMesh[] = [];

  // the eye and its slit pupil (the pupil faces south, towards the Earth and the player)
  const eyeRadius = ARBITER_OUTER_RADIUS * 0.28;
  const eye = CreateIcoSphere('arbiterEye', { radius: eyeRadius, subdivisions: 4, flat: true }, scene);
  eye.parent = root;
  eye.material = m.arbiterEye;
  eye.isPickable = true;
  pickables.push(eye);
  const pupil = box(scene, 'arbiterPupil', [eyeRadius * 0.17, eyeRadius * 1.35, 0.12], m.inkVoid, { z: -eyeRadius * 0.96, parent: root });
  makeStatic(pupil);

  // An invisible, generous target around the whole instrument, so the player can inspect it without aiming at a thin ring.
  const target = CreateSphere('arbiterTarget', { diameter: ARBITER_OUTER_RADIUS * 1.5, segments: 8 }, scene);
  target.parent = root;
  target.isVisible = false; // not drawn at all: it only exists to be looked at
  target.isPickable = true;
  pickables.push(target);

  // gimbal rings, each turning at its own speed
  const rings: Array<{ mesh: Mesh; speed: number }> = RINGS.map((spec, i) => {
    const ring = CreateTorus(`arbiterRing${i}`, { diameter: spec.diameter, thickness: spec.thickness, tessellation: 24 }, scene);
    ring.parent = root;
    ring.rotation.x = spec.tiltX;
    ring.rotation.z = spec.tiltZ;
    ring.material = spec.material === 'copper' ? m.copper : m.patina;
    ring.isPickable = true;
    pickables.push(ring);
    return { mesh: ring, speed: spec.speed };
  });

  // tick marks round the outer ring, like the edge of a ruler: copies of one small bar, carried by the ring
  const outer = rings[rings.length - 1]!.mesh;
  const tick = hide(box(scene, 'arbiterTick', [0.1, 0.5, 0.1], m.patinaGlow));
  const ticks = 32;
  for (let i = 0; i < ticks; i++) {
    const angle = (i / ticks) * Math.PI * 2;
    const t = copyOf(tick, `arbiterTick${i}`, { x: Math.cos(angle) * (RINGS[RINGS.length - 1]!.diameter / 2), z: Math.sin(angle) * (RINGS[RINGS.length - 1]!.diameter / 2), parent: outer });
    t.rotation.y = -angle;
    t.isPickable = false;
  }

  // giant dividers: two long arms from a hub below the eye, points hovering just above the Earth
  const hub = CreateSphere('arbiterHub', { diameter: 0.6, segments: 8 }, scene);
  hub.position.set(ARBITER_CENTER.x, ARBITER_CENTER.y - 1.0, ARBITER_CENTER.z - 0.6);
  hub.material = m.copper;
  makeStatic(hub);
  for (const side of [-1, 1]) {
    const from = new Vector3(side * 0.18, ARBITER_CENTER.y - 1.0, ARBITER_CENTER.z - 0.6);
    const to = new Vector3(side * 0.5, EARTH_CENTER.y + EARTH_RADIUS + 0.75, EARTH_CENTER.z + 0.3);
    const length = Vector3.Distance(from, to);
    const arm = box(scene, `arbiterArm${side}`, [0.2, 0.2, length], m.copper, {
      x: (from.x + to.x) / 2,
      y: (from.y + to.y) / 2,
      z: (from.z + to.z) / 2,
    });
    arm.lookAt(to); // the arm's long axis points at its tip
    makeStatic(arm);
  }

  let clock = 0;
  const bright = COLORS.parchment;
  return {
    pickables,
    update(dt: number, speaking: boolean): void {
      clock += dt * (speaking ? 5 : 1.5);
      const spin = speaking ? 2.4 : 1;
      for (const r of rings) r.mesh.rotation.y += r.speed * dt * spin;
      const pulse = speaking ? 0.8 + 0.2 * Math.sin(clock) : 0.93 + 0.07 * Math.sin(clock); // bright, and a little brighter and livelier while it speaks
      m.arbiterEye.emissiveColor = toColor3(scaleRgb(bright, pulse));
    },
  };
}
