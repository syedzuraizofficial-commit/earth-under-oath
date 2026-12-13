// The 3D test room, built from original procedural shapes (no downloaded models, textures or sounds).
//
// What is in it: a circular stone room with pillars and a glowing ceiling ring, a raised dais with a floating
// low-poly Earth and two slowly turning rings, and one small glowing "beacon" you can interact with.
//
// Budget rules we follow: few materials (shared), no shadows, no post-processing, only a few animated meshes.
// Static meshes are "frozen" so Babylon does not recalculate them every frame.

import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreateIcoSphere } from '@babylonjs/core/Meshes/Builders/icoSphereBuilder';
import { CreatePolyhedron } from '@babylonjs/core/Meshes/Builders/polyhedronBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Scene } from '@babylonjs/core/scene';
import { earthColorAt } from './earthColor';
import { EYE_HEIGHT, type PlayerPose, type PositionConstraint, type RoomBounds } from './movement';

export const ROOM_RADIUS = 10;
const WALL_HEIGHT = 7;
const DAIS_RADIUS = 2;

/** Where the player may walk: outside the dais, inside the pillars. */
export const ROOM_BOUNDS: RoomBounds = { innerRadius: 2.7, outerRadius: 8.2 };
export const START_POSE: PlayerPose = { x: 0, z: -7, yaw: 0, pitch: 0 };

/** Extra scene "load" used to test whether a computer can handle the full budget. Level 0 is the normal room. */
export const LOAD_MESH_COUNTS = [0, 40, 80];
export const LOAD_LEVELS = LOAD_MESH_COUNTS.length;

export interface SpikeWorld {
  readonly kind: 'spike';
  readonly startPose: PlayerPose;
  readonly constraint: RoomBounds | PositionConstraint;
  scene: Scene;
  camera: FreeCamera;
  earth: Mesh;
  beacon: Mesh;
  beaconMaterial: StandardMaterial;
  loadLevel(): number;
  setLoadLevel(level: number): void;
  /** Animate the turning Earth, rings and beacon. dt is in seconds. */
  update(dt: number): void;
  dispose(): void;
}

export interface StaticBudget {
  meshes: number;
  materials: number;
  triangles: number;
}

/** Counts everything in the scene (not just what is on screen). */
export function measureStaticBudget(scene: Scene): StaticBudget {
  const materials = new Set<unknown>();
  let triangles = 0;
  let meshes = 0;
  for (const mesh of scene.meshes) {
    if (!mesh.isEnabled()) continue;
    meshes += 1;
    triangles += mesh.getTotalIndices() / 3;
    if (mesh.material) materials.add(mesh.material);
  }
  return { meshes, materials: materials.size, triangles };
}

function makeMaterial(scene: Scene, name: string, diffuse: Color3, emissive: Color3 = Color3.Black(), glow = false): StandardMaterial {
  const material = new StandardMaterial(name, scene);
  material.diffuseColor = diffuse;
  material.emissiveColor = emissive;
  material.specularColor = Color3.Black(); // no shiny highlights: cheaper to draw
  material.disableLighting = glow; // glowing parts ignore lights completely
  return material;
}

/** A static mesh: not pickable, and Babylon is told it never moves. */
function makeStatic<T extends Mesh>(mesh: T): T {
  mesh.isPickable = false;
  mesh.freezeWorldMatrix();
  mesh.doNotSyncBoundingInfo = true;
  return mesh;
}

export function createSpikeWorld(engine: AbstractEngine, initialLoadLevel = 0): SpikeWorld {
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.02, 0.03, 0.07, 1);
  scene.skipPointerMovePicking = true; // we pick with our own ray, not on every mouse move

  // ---- camera (our own controller moves it; Babylon's built-in inputs are removed) ------------------
  const camera = new FreeCamera('camera', new Vector3(START_POSE.x, EYE_HEIGHT, START_POSE.z), scene);
  camera.inputs.clear();
  camera.minZ = 0.1;
  camera.maxZ = 60;
  camera.fov = 1.2; // about 69 degrees

  // ---- lights: two, no shadows ----------------------------------------------------------------------
  const sky = new HemisphericLight('sky', new Vector3(0, 1, 0), scene);
  sky.intensity = 0.55;
  sky.groundColor = new Color3(0.08, 0.08, 0.16);
  const glow = new PointLight('glow', new Vector3(0, 3.2, 0), scene);
  glow.intensity = 0.8;
  glow.range = 16;
  glow.diffuse = new Color3(1, 0.9, 0.7);

  // ---- shared materials (six in total, plus one for the optional extra load) -----------------------
  const stone = makeMaterial(scene, 'stone', new Color3(0.2, 0.21, 0.3));
  const wall = makeMaterial(scene, 'wall', new Color3(0.16, 0.17, 0.27));
  const bronze = makeMaterial(scene, 'bronze', new Color3(0.55, 0.38, 0.18), new Color3(0.08, 0.05, 0.02));
  const gold = makeMaterial(scene, 'gold', Color3.Black(), new Color3(0.95, 0.75, 0.3), true);
  const earthMaterial = makeMaterial(scene, 'earth', Color3.White(), new Color3(0.12, 0.12, 0.12));
  const beaconMaterial = makeMaterial(scene, 'beacon', new Color3(0.1, 0.2, 0.4), new Color3(0.2, 0.5, 0.9), true);
  const propMaterial = makeMaterial(scene, 'props', new Color3(0.3, 0.45, 0.6), new Color3(0.1, 0.18, 0.28));
  for (const material of [stone, wall, bronze, gold, earthMaterial, propMaterial]) material.freeze();

  // ---- the room (all static) -------------------------------------------------------------------------
  const floor = CreateCylinder('floor', { height: 0.2, diameter: ROOM_RADIUS * 2, tessellation: 48 }, scene);
  floor.position.y = -0.1;
  floor.material = stone;
  makeStatic(floor);

  const wallMesh = CreateCylinder(
    'wall',
    { height: WALL_HEIGHT, diameter: ROOM_RADIUS * 2, tessellation: 48, cap: Mesh.NO_CAP, sideOrientation: Mesh.BACKSIDE },
    scene,
  );
  wallMesh.position.y = WALL_HEIGHT / 2;
  wallMesh.material = wall;
  makeStatic(wallMesh);

  const ceiling = CreateCylinder('ceiling', { height: 0.2, diameter: ROOM_RADIUS * 2, tessellation: 48 }, scene);
  ceiling.position.y = WALL_HEIGHT + 0.1;
  ceiling.material = wall;
  makeStatic(ceiling);

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const pillar = CreateCylinder(`pillar${i}`, { height: WALL_HEIGHT - 0.3, diameter: 0.7, tessellation: 10 }, scene);
    pillar.position.set(Math.sin(angle) * 8.8, (WALL_HEIGHT - 0.3) / 2, Math.cos(angle) * 8.8);
    pillar.material = bronze;
    makeStatic(pillar);
  }

  const ceilingRing = CreateTorus('ceilingRing', { diameter: 14, thickness: 0.18, tessellation: 32 }, scene);
  ceilingRing.position.y = WALL_HEIGHT - 0.25;
  ceilingRing.material = gold;
  makeStatic(ceilingRing);

  const dais = CreateCylinder('dais', { height: 0.5, diameter: DAIS_RADIUS * 2, tessellation: 32 }, scene);
  dais.position.y = 0.25;
  dais.material = bronze;
  makeStatic(dais);

  const daisRing = CreateTorus('daisRing', { diameter: DAIS_RADIUS * 2 + 0.2, thickness: 0.08, tessellation: 24 }, scene);
  daisRing.position.y = 0.5;
  daisRing.material = gold;
  makeStatic(daisRing);

  // ---- the floating Earth and two turning rings (these animate) -----------------------------------
  const earth = CreateIcoSphere('earth', { radius: 1.1, subdivisions: 3, flat: true }, scene);
  earth.position.y = 2.6;
  earth.material = earthMaterial;
  earth.isPickable = true; // pickable so it blocks the interaction ray (you cannot activate things through it)
  const positions = earth.getVerticesData(VertexBuffer.PositionKind);
  if (positions) {
    const colors: number[] = [];
    for (let i = 0; i < positions.length; i += 3) {
      const [r, g, b] = earthColorAt(positions[i] ?? 0, positions[i + 1] ?? 0, positions[i + 2] ?? 0);
      colors.push(r, g, b, 1);
    }
    earth.setVerticesData(VertexBuffer.ColorKind, colors);
  }

  const ringA = CreateTorus('ringA', { diameter: 3.6, thickness: 0.06, tessellation: 24 }, scene);
  ringA.position.y = 2.6;
  ringA.rotation.x = 0.5;
  ringA.material = gold;
  ringA.isPickable = false;
  const ringB = CreateTorus('ringB', { diameter: 4.6, thickness: 0.05, tessellation: 24 }, scene);
  ringB.position.y = 2.6;
  ringB.rotation.z = 0.7;
  ringB.material = gold;
  ringB.isPickable = false;

  // ---- the interaction target: a small crystal on a pedestal ----------------------------------------
  const pedestal = CreateCylinder('pedestal', { height: 0.9, diameterTop: 0.35, diameterBottom: 0.55, tessellation: 12 }, scene);
  pedestal.position.set(0, 0.45, -5);
  pedestal.material = bronze;
  makeStatic(pedestal);

  const beacon = CreatePolyhedron('beacon', { type: 1, size: 0.4 }, scene); // type 1 = octahedron
  beacon.position.set(0, 1.5, -5);
  beacon.material = beaconMaterial;
  beacon.isPickable = true;

  // ---- optional extra load, to test the full budget -----------------------------------------------
  let loadMeshes: Mesh[] = [];
  let level = 0;

  function setLoadLevel(next: number): void {
    const wanted = LOAD_MESH_COUNTS[next] ?? 0;
    for (const mesh of loadMeshes) mesh.dispose();
    loadMeshes = [];
    level = LOAD_MESH_COUNTS[next] === undefined ? 0 : next;
    const goldenAngle = 2.399963;
    for (let i = 0; i < wanted; i++) {
      const radius = 3.6 + 4 * Math.sqrt(i / Math.max(1, wanted));
      const angle = i * goldenAngle;
      const height = 0.5 + 5 * ((i * 0.618) % 1);
      const orb = CreateSphere(`load${i}`, { diameter: 0.5, segments: 10 }, scene);
      orb.position.set(Math.sin(angle) * radius, height, Math.cos(angle) * radius);
      orb.material = propMaterial;
      loadMeshes.push(makeStatic(orb));
    }
  }
  setLoadLevel(initialLoadLevel);

  return {
    kind: 'spike',
    startPose: START_POSE,
    constraint: ROOM_BOUNDS,
    scene,
    camera,
    earth,
    beacon,
    beaconMaterial,
    loadLevel: () => level,
    setLoadLevel,
    update(dt: number): void {
      earth.rotation.y += dt * 0.12;
      ringA.rotation.y += dt * 0.3;
      ringB.rotation.x += dt * 0.2;
      beacon.rotation.y += dt * 0.8;
    },
    dispose(): void {
      scene.dispose(); // also disposes every mesh, material and light in it
    },
  };
}
