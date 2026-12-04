// The Tribunal of Measures: puts the chamber, centrepiece, doors and Arbiter together with lights, and animates them.
//
// Budget (see docs): about 50,000 visible triangles and 100 draw calls at most, shared materials, no shadows,
// no post-processing, no physics. Static things are "frozen"; only the Earth, its rings, the Arbiter and a few glows move.

import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Scene } from '@babylonjs/core/scene';
import { constrainToLayout } from '../collision';
import { EYE_HEIGHT, type PlayerPose, type PositionConstraint } from '../movement';
import { mixRgb, scaleRgb } from '../palette';
import { buildArbiter } from './arbiter';
import { makeStatic } from './build';
import { buildCenterpiece } from './centerpiece';
import { buildChamber } from './chamber';
import { buildDoors } from './doors';
import { ARBITER_CENTER, COLLISION_LAYOUT, EARTH_CENTER, SPAWN } from './layout';
import { COLORS, createTribunalMaterials, toColor3 } from './materials';
import type { InspectableId } from './state';

/** Extra floating test spheres, to see whether a computer can cope with more than the real scene (benchmark use only). */
export const TRIBUNAL_LOAD_COUNTS = [0, 20, 40];
export const TRIBUNAL_LOAD_LEVELS = TRIBUNAL_LOAD_COUNTS.length;

export interface TribunalWorld {
  readonly kind: 'tribunal';
  readonly startPose: PlayerPose;
  readonly constraint: PositionConstraint;
  scene: Scene;
  camera: FreeCamera;
  /** Things the player can look at and inspect with E. */
  interactables: Array<{ mesh: AbstractMesh; id: InspectableId }>;
  loadLevel(): number;
  setLoadLevel(level: number): void;
  /** Animate the Earth, the Arbiter and the glows. dt is in seconds. */
  update(dt: number): void;
  /** 0 = nearly dark, 1 = full light. Used to bring the lights up during the opening. */
  setLightLevel(level: number): void;
  setArbiterSpeaking(speaking: boolean): void;
  dispose(): void;
}

export function createTribunalWorld(engine: AbstractEngine, initialLoadLevel = 0): TribunalWorld {
  const scene = new Scene(engine);
  scene.clearColor = new Color4(COLORS.ink[0], COLORS.ink[1], COLORS.ink[2], 1);
  scene.skipPointerMovePicking = true;

  const camera = new FreeCamera('camera', new Vector3(SPAWN.x, EYE_HEIGHT, SPAWN.z), scene);
  camera.inputs.clear();
  camera.minZ = 0.1;
  camera.maxZ = 60;
  camera.fov = 1.2;

  // three lights: cool ambient light, a warm light at the Earth, a patina-coloured light at the Arbiter. No shadows.
  const ambient = new HemisphericLight('ambient', new Vector3(0, 1, 0), scene);
  ambient.diffuse = toColor3(mixRgb(COLORS.blue, COLORS.parchment, 0.35));
  ambient.groundColor = toColor3(COLORS.ink);
  // The key light stands on the player's side, above and in front of the Earth, so the Earth's visible face is lit
  // (a light placed inside the Earth would light nothing on its surface).
  const earthLight = new PointLight('earthLight', new Vector3(EARTH_CENTER.x + 2, EARTH_CENTER.y + 3, EARTH_CENTER.z - 6), scene);
  earthLight.diffuse = toColor3(COLORS.parchment);
  earthLight.range = 34;
  const arbiterLight = new PointLight('arbiterLight', new Vector3(ARBITER_CENTER.x, ARBITER_CENTER.y - 0.6, ARBITER_CENTER.z - 1), scene);
  arbiterLight.diffuse = toColor3(mixRgb(COLORS.patina, COLORS.parchment, 0.2));
  arbiterLight.range = 22;
  const baseIntensity = { ambient: 0.55, earth: 1.25, arbiter: 1.0 };
  function setLightLevel(level: number): void {
    const k = Math.max(0, Math.min(1, level));
    ambient.intensity = baseIntensity.ambient * k;
    earthLight.intensity = baseIntensity.earth * k;
    arbiterLight.intensity = baseIntensity.arbiter * k;
  }
  setLightLevel(1);

  const materials = createTribunalMaterials(scene);
  buildChamber(scene, materials);
  const centerpiece = buildCenterpiece(scene, materials);
  const doors = buildDoors(scene, materials);
  const arbiter = buildArbiter(scene, materials);

  const interactables: TribunalWorld['interactables'] = [
    { mesh: centerpiece.earth, id: 'earth' },
    { mesh: centerpiece.loomTop, id: 'loom' },
    ...arbiter.pickables.map((mesh) => ({ mesh, id: 'arbiter' as const })),
    ...doors.map((d) => ({ mesh: d.slab as AbstractMesh, id: `door-${d.id}` as const })),
  ];

  // ---- optional extra load (benchmark use) ----
  let loadMeshes: Mesh[] = [];
  let level = 0;
  function setLoadLevel(next: number): void {
    const wanted = TRIBUNAL_LOAD_COUNTS[next] ?? 0;
    for (const mesh of loadMeshes) mesh.dispose();
    loadMeshes = [];
    level = TRIBUNAL_LOAD_COUNTS[next] === undefined ? 0 : next;
    const goldenAngle = 2.399963;
    for (let i = 0; i < wanted; i++) {
      const radius = 6 + 5.5 * Math.sqrt(i / Math.max(1, wanted));
      const angle = i * goldenAngle;
      const orb = CreateSphere(`load${i}`, { diameter: 0.5, segments: 10 }, scene);
      orb.position.set(Math.sin(angle) * radius, 0.8 + 5.5 * ((i * 0.618) % 1), Math.cos(angle) * radius);
      orb.material = materials.props;
      loadMeshes.push(makeStatic(orb));
    }
  }
  setLoadLevel(initialLoadLevel);

  let clock = 0;
  let speaking = false;
  const patina = COLORS.patina;

  return {
    kind: 'tribunal',
    startPose: SPAWN,
    constraint: (x, z) => constrainToLayout(x, z, COLLISION_LAYOUT),
    scene,
    camera,
    interactables,
    loadLevel: () => level,
    setLoadLevel,
    setLightLevel,
    setArbiterSpeaking: (on) => {
      speaking = on;
    },
    update(dt: number): void {
      clock += dt;
      centerpiece.update(dt);
      arbiter.update(dt, speaking);
      materials.doorGlow.emissiveColor = toColor3(scaleRgb(patina, 0.75 + 0.25 * Math.sin(clock * 2.2)));
    },
    dispose(): void {
      scene.dispose();
    },
  };
}
