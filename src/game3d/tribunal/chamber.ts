// The room itself: floor, wall, domed ceiling with its monumental structure, dark basalt pillars, and the stars.

import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { Scene } from '@babylonjs/core/scene';
import { box, copyOf, cylinder, hide, makeStatic } from './build';
import { CHAMBER_RADIUS, DOME_RISE, PILLAR_COUNT, WALL_HEIGHT, pillarPositions, polar } from './layout';
import type { TribunalMaterials } from './materials';

/** Height of the dome's surface above the floor at a given distance from the centre (it is a flattened half-sphere). */
export function domeHeightAt(horizontalDistance: number): number {
  return WALL_HEIGHT + DOME_RISE * Math.sqrt(Math.max(0, 1 - (horizontalDistance / CHAMBER_RADIUS) ** 2));
}

function buildStars(scene: Scene, m: TribunalMaterials): void {
  let seed = 12345; // the same stars every time
  const random = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const count = 240;
  for (let i = 0; i < count; i++) {
    const elevation = (6 + random() * 84) * (Math.PI / 180);
    const azimuth = random() * Math.PI * 2;
    const px = Math.cos(elevation) * Math.cos(azimuth) * 13.2;
    const pz = Math.cos(elevation) * Math.sin(azimuth) * 13.2;
    const py = WALL_HEIGHT + Math.sin(elevation) * DOME_RISE * 0.92;
    const toCentre = new Vector3(-px, WALL_HEIGHT - py, -pz).normalize();
    const side = Vector3.Cross(toCentre, Vector3.Up()).normalize();
    const up = Vector3.Cross(side, toCentre).normalize();
    const size = 0.05 + random() * 0.09;
    const base = positions.length / 3;
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      positions.push(px + (side.x * dx + up.x * dy) * size, py + (side.y * dx + up.y * dy) * size, pz + (side.z * dx + up.z * dy) * size);
      normals.push(toCentre.x, toCentre.y, toCentre.z);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const stars = new Mesh('stars', scene);
  const data = new VertexData();
  data.positions = positions;
  data.normals = normals;
  data.indices = indices;
  data.applyToMesh(stars);
  stars.material = m.parchmentGlow;
  makeStatic(stars);
}

export function buildChamber(scene: Scene, m: TribunalMaterials): void {
  // ---- floor, with two thin inlaid rings (a bigger copper disc under a floor-coloured one leaves a copper line) ----
  makeStatic(cylinder(scene, 'floor', { diameter: CHAMBER_RADIUS * 2, height: 0.3, tessellation: 64 }, m.basalt, { y: -0.15 }));
  const inlay = (name: string, radius: number, line: Mesh['material'], height: number) => {
    makeStatic(cylinder(scene, `${name}Line`, { diameter: radius * 2 + 0.16, height: 0.02, tessellation: 64 }, line!, { y: height }));
    makeStatic(cylinder(scene, `${name}Fill`, { diameter: radius * 2, height: 0.02, tessellation: 64 }, m.basalt, { y: height + 0.004 }));
  };
  inlay('floorRingOuter', 10.6, m.patinaGlow, 0.011);
  inlay('floorRingInner', 6.4, m.copper, 0.011);

  // ---- wall (open tube, seen from inside) and the dome above it ----
  const wall = CreateCylinder('wall', { diameter: CHAMBER_RADIUS * 2, height: WALL_HEIGHT, tessellation: 48, cap: Mesh.NO_CAP, sideOrientation: Mesh.BACKSIDE }, scene);
  wall.position.y = WALL_HEIGHT / 2;
  wall.material = m.basalt;
  makeStatic(wall);
  const dome = CreateSphere('dome', { diameter: CHAMBER_RADIUS * 2, segments: 24, slice: 0.5, sideOrientation: Mesh.BACKSIDE }, scene);
  dome.scaling.y = DOME_RISE / CHAMBER_RADIUS;
  dome.position.y = WALL_HEIGHT;
  dome.material = m.inkVoid;
  makeStatic(dome);

  buildStars(scene, m);

  // ---- monumental ceiling structure: an oculus ring, three great rings, and twelve beams from oculus to wall ----
  const oculusRadius = 3.2;
  const ring = (name: string, radius: number, thickness: number, material: Mesh['material']) => {
    const t = CreateTorus(name, { diameter: radius * 2, thickness, tessellation: 28 }, scene);
    t.position.y = domeHeightAt(radius) - 0.1;
    t.material = material;
    return makeStatic(t);
  };
  ring('oculusRing', oculusRadius, 0.22, m.patinaGlow);
  ring('ceilingRingOuter', 12, 0.2, m.copper);
  ring('ceilingRingMiddle', 8.6, 0.18, m.patina);
  ring('ceilingRingInner', 5.6, 0.16, m.copper);

  const spokeTop = new Vector3(0, domeHeightAt(oculusRadius) - 0.1, 0);
  const spokeLength = Math.hypot(CHAMBER_RADIUS - 0.4 - oculusRadius, spokeTop.y - WALL_HEIGHT);
  const spoke = hide(box(scene, 'spoke', [0.3, 0.3, spokeLength], m.copper));
  const spokes = 12;
  for (let i = 0; i < spokes; i++) {
    const azimuth = (i / spokes) * 360 + 15;
    const inner = polar(azimuth, oculusRadius);
    const outer = polar(azimuth, CHAMBER_RADIUS - 0.4);
    const a = new Vector3(inner.x, spokeTop.y, inner.z);
    const b = new Vector3(outer.x, WALL_HEIGHT, outer.z);
    const beam = copyOf(spoke, `spoke${i}`, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 });
    beam.lookAt(b); // the beam's long axis points from the oculus to the wall
    makeStatic(beam);
  }
  makeStatic(spoke);

  // ---- twelve dark basalt pillars between the doors: one shared shape, drawn as copies ----
  const shaft = hide(cylinder(scene, 'pillarShaft', { diameter: 1.2, height: WALL_HEIGHT, tessellation: 8 }, m.basalt));
  const foot = hide(cylinder(scene, 'pillarFoot', { diameter: 1.9, height: 0.45, tessellation: 8 }, m.copper));
  const cap = hide(cylinder(scene, 'pillarCap', { diameter: 1.75, height: 0.4, tessellation: 8 }, m.copper));
  const pillars = pillarPositions();
  if (pillars.length !== PILLAR_COUNT) throw new Error('Pillar count mismatch');
  pillars.forEach((p, i) => {
    makeStatic(copyOf(shaft, `pillar${i}`, { x: p.x, y: WALL_HEIGHT / 2, z: p.z }));
    makeStatic(copyOf(foot, `pillarFoot${i}`, { x: p.x, y: 0.225, z: p.z }));
    makeStatic(copyOf(cap, `pillarCap${i}`, { x: p.x, y: WALL_HEIGHT - 0.2, z: p.z }));
  });
  makeStatic(shaft);
  makeStatic(foot);
  makeStatic(cap);
}
