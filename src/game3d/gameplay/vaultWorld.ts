// THE CORE VAULT AS A REAL PLACE.
//
// The logic of the vault already existed (vault.ts, windSim.ts); this file gives it a room to happen in.
// It is built into the SAME Babylon scene as the courtroom, but 100 m to the south, and it is switched OFF until the
// player steps through Door I. While it is off, Babylon does not draw or pick any of it.
//
// Everything here is deliberately cheap, because the target computer is an Intel HD Graphics 4600:
//   - one shared material set (the courtroom's), no textures, no shadows, no post-processing;
//   - simple shapes, and copies of one shape wherever possible;
//   - the solar wind is ONE mesh with "thin instances" (60 moving dots in a single draw call), not 60 meshes.

import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreateIcoSphere } from '@babylonjs/core/Meshes/Builders/icoSphereBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Scene } from '@babylonjs/core/scene';
import '@babylonjs/core/Meshes/thinInstanceMesh'; // adds thinInstanceSetBuffer (a side-effect import, needed because we import Babylon piece by piece)
import type { PlayerPose } from '../movement';
import { mixRgb, scaleRgb } from '../palette';
import { cylinder, makeStatic } from '../tribunal/build';
import { COLORS, type TribunalMaterials } from '../tribunal/materials';
import {
  EXIT_AZIMUTH,
  EXIT_RADIUS,
  STATION_AZIMUTH,
  STATION_RADIUS,
  VAULT_ATMOSPHERE_RADIUS,
  VAULT_CENTER,
  VAULT_CORE_RADIUS,
  VAULT_FIELD_RADIUS,
  VAULT_FLOOR_RADIUS,
  VAULT_PLANET_RADIUS,
  VAULT_PLANET_Y,
  VAULT_SPAWN,
  vaultLocal,
  vaultWorld,
} from './layout';
import { WindSim } from './windSim';
import { STATIONS, type StationId, type VaultLook } from './vault';

export interface VaultInteractable {
  mesh: AbstractMesh;
  id: StationId | 'vault-exit';
}

export interface VaultWorld {
  readonly kind: 'vault';
  /** Where the player appears when they step through Door I. */
  readonly startPose: PlayerPose;
  /** The four stations and the gate back to the Tribunal. */
  readonly interactables: VaultInteractable[];
  /** Every mesh this room owns, so the whole room can be switched on and off as one. */
  readonly meshes: readonly AbstractMesh[];
  /** The one light that belongs to this room. */
  setEnabled(on: boolean): void;
  isEnabled(): boolean;
  /** Show and animate whatever the current game state says (stirred core, field, wind, open gate). dt is in seconds. */
  update(dt: number, look: VaultLook): void;
  dispose(): void;
}

const WALL_HEIGHT = 8;
const DOME_SEGMENTS = 12;
const WIND_COUNT = 60;

export function buildVaultRoom(scene: Scene, m: TribunalMaterials): VaultWorld {
  const meshesBefore = scene.meshes.length;
  const cx = VAULT_CENTER.x;
  const cz = VAULT_CENTER.z;

  // ---- floor, a thin glowing ring, the wall and a plain dark dome ----
  makeStatic(cylinder(scene, 'vaultFloor', { diameter: VAULT_FLOOR_RADIUS * 2, height: 0.3, tessellation: 48 }, m.basalt, { x: cx, y: -0.15, z: cz }));
  makeStatic(cylinder(scene, 'vaultFloorRing', { diameter: VAULT_FLOOR_RADIUS * 2 - 1.2, height: 0.02, tessellation: 48 }, m.patinaGlow, { x: cx, y: 0.012, z: cz }));
  // The wall is an open tube seen from the inside (same trick as the courtroom).
  const wall = CreateCylinder('vaultWall', { diameter: VAULT_FLOOR_RADIUS * 2, height: WALL_HEIGHT, tessellation: 40, cap: Mesh.NO_CAP, sideOrientation: Mesh.BACKSIDE }, scene);
  wall.position.set(cx, WALL_HEIGHT / 2, cz);
  wall.material = m.basalt;
  makeStatic(wall);
  const dome = CreateSphere('vaultDome', { diameter: VAULT_FLOOR_RADIUS * 2, segments: DOME_SEGMENTS, slice: 0.5, sideOrientation: Mesh.BACKSIDE }, scene);
  dome.scaling.y = 0.55;
  dome.position.set(cx, WALL_HEIGHT, cz);
  dome.material = m.inkVoid;
  makeStatic(dome);

  // ---- the planet at the middle of the memory ----
  // The planet is see-through so the glowing core inside it can be seen: that is the whole point of this room.
  const planetMaterial = new StandardMaterial('vaultPlanet', scene);
  planetMaterial.diffuseColor = toColour(scaleRgb(COLORS.blue, 1.7));
  planetMaterial.emissiveColor = toColour(scaleRgb(COLORS.blue, 0.35));
  planetMaterial.specularColor = Color3.Black();
  planetMaterial.alpha = 0.55;
  planetMaterial.backFaceCulling = false;
  planetMaterial.freeze();

  const planet = CreateIcoSphere('vaultPlanetMesh', { radius: VAULT_PLANET_RADIUS, subdivisions: 3, flat: true }, scene);
  planet.position.set(cx, VAULT_PLANET_Y, cz);
  planet.material = planetMaterial;
  planet.isPickable = false;

  const core = CreateSphere('vaultCore', { diameter: VAULT_CORE_RADIUS * 2, segments: 12 }, scene);
  core.position.copyFrom(planet.position);
  core.material = m.copperGlow;
  core.isPickable = false;

  const air = CreateSphere('vaultAir', { diameter: VAULT_ATMOSPHERE_RADIUS * 2, segments: 16 }, scene);
  air.position.copyFrom(planet.position);
  air.material = m.halo;
  air.isPickable = false;
  makeStatic(air);

  // ---- the magnetic field: three rings standing in different planes ----
  const fieldRings: Mesh[] = [0, 60, 120].map((angle, i) => {
    const ring = CreateTorus(`vaultField${i}`, { diameter: VAULT_FIELD_RADIUS * 2, thickness: 0.06, tessellation: 16 }, scene);
    ring.position.copyFrom(planet.position);
    ring.rotation.x = (angle * Math.PI) / 180;
    ring.material = m.patinaGlow;
    ring.isPickable = false;
    return ring;
  });

  // ---- the four stations, in a ring around the planet (order is the cause-and-effect chain) ----
  const interactables: VaultInteractable[] = [];
  const doneRings = new Map<StationId, Mesh>();
  for (const station of STATIONS) {
    const at = vaultWorld(vaultLocal(STATION_AZIMUTH[station.id], STATION_RADIUS));
    // The console is the thing the player looks at and presses E on.
    const console = cylinder(scene, `vaultStation-${station.id}`, { diameter: 1.1, height: 1.3, tessellation: 12 }, m.basaltLight, { x: at.x, y: 0.65, z: at.z });
    makeStatic(console);
    console.isPickable = true; // the one thing in this room that must be picked
    // A glowing "lamp" on top of each console, so it can be found in the dark.
    makeStatic(cylinder(scene, `vaultLamp-${station.id}`, { diameter: 0.42, height: 0.1, tessellation: 12 }, m.copperGlow, { x: at.x, y: 1.36, z: at.z }));
    // A ring on the floor that lights up once the station has been used (the player's progress, made visible).
    const done = CreateTorus(`vaultDone-${station.id}`, { diameter: 1.7, thickness: 0.05, tessellation: 14 }, scene);
    done.position.set(at.x, 0.05, at.z);
    done.material = m.parchmentGlow;
    done.isPickable = false;
    done.isVisible = false;
    makeStatic(done);
    doneRings.set(station.id, done);
    interactables.push({ mesh: console, id: station.id });
  }

  // ---- the gate back to the Tribunal (north) ----
  const gateAt = vaultWorld(vaultLocal(EXIT_AZIMUTH, EXIT_RADIUS));
  const gateRing = CreateTorus('vaultGate', { diameter: 3.4, thickness: 0.12, tessellation: 20 }, scene);
  gateRing.position.set(gateAt.x, 2.4, gateAt.z);
  gateRing.material = m.copperGlow;
  gateRing.isPickable = false;
  makeStatic(gateRing);
  const gateGlow = CreateSphere('vaultGateGlow', { diameter: 2.9, segments: 12 }, scene);
  gateGlow.position.set(gateAt.x, 2.4, gateAt.z);
  gateGlow.material = m.halo;
  gateGlow.isPickable = false;
  gateGlow.isVisible = false;
  makeStatic(gateGlow);
  // An invisible target big enough to press E on when standing at the mouth of the gate.
  const gateTarget = CreateSphere('vaultGateTarget', { diameter: 3.4, segments: 8 }, scene);
  gateTarget.position.set(gateAt.x, 2.2, gateAt.z);
  gateTarget.isVisible = false;
  gateTarget.isPickable = true;
  interactables.push({ mesh: gateTarget, id: 'vault-exit' });

  // ---- the solar wind: one mesh, sixty moving dots (thin instances) ----
  const wind = CreateSphere('vaultWind', { diameter: 0.16, segments: 4 }, scene);
  wind.position.set(cx, 0, cz); // the dots carry their own positions
  wind.material = m.parchmentGlow;
  wind.isPickable = false;
  const windData = new Float32Array(WIND_COUNT * 16);
  wind.thinInstanceSetBuffer('matrix', windData, 16);
  const sim = new WindSim(WIND_COUNT);

  // ---- one light of our own, so the memory feels different from the courtroom ----
  const light = new PointLight('vaultLight', new Vector3(cx, VAULT_PLANET_Y + 1.5, cz), scene);
  light.diffuse = toColour(mixRgb(COLORS.patina, COLORS.parchment, 0.35));
  light.range = 26;

  const meshes = scene.meshes.slice(meshesBefore);
  let enabled = false;

  function writeWind(): void {
    for (let i = 0; i < WIND_COUNT; i++) {
      const p = sim.particles[i]!;
      const o = i * 16;
      windData[o + 0] = 1;
      windData[o + 1] = 0;
      windData[o + 2] = 0;
      windData[o + 3] = 0;
      windData[o + 4] = 0;
      windData[o + 5] = 1;
      windData[o + 6] = 0;
      windData[o + 7] = 0;
      windData[o + 8] = 0;
      windData[o + 9] = 0;
      windData[o + 10] = 1;
      windData[o + 11] = 0;
      windData[o + 12] = cx + p.x;
      windData[o + 13] = p.y;
      windData[o + 14] = cz + p.z;
      windData[o + 15] = 1;
    }
  }
  writeWind();
  wind.thinInstanceBufferUpdated('matrix');

  return {
    kind: 'vault',
    startPose: { ...VAULT_SPAWN },
    interactables,
    meshes,
    setEnabled(on: boolean): void {
      enabled = on;
      for (const mesh of meshes) mesh.setEnabled(on);
      light.setEnabled(on);
      if (on) wind.thinInstanceBufferUpdated('matrix'); // the buffer was never uploaded while the room was off
    },
    isEnabled: () => enabled,
    update(dt: number, look: VaultLook): void {
      if (!enabled) return;
      planet.rotation.y += dt * 0.08;
      core.isVisible = look.convection;
      air.isVisible = look.erosionVisible;
      for (const ring of fieldRings) {
        ring.isVisible = look.fieldVisible;
        ring.rotation.y += dt * 0.15;
      }
      for (const [id, ring] of doneRings) ring.isVisible = look.stationsDone.includes(id);
      gateGlow.isVisible = look.portalOpen;
      wind.isVisible = look.windOn;
      if (look.windOn) {
        sim.step(dt, look.fieldOn);
        writeWind();
        wind.thinInstanceBufferUpdated('matrix');
      }
    },
    dispose(): void {
      for (const mesh of meshes) mesh.dispose();
      planetMaterial.dispose();
      light.dispose();
    },
  };
}

function toColour(rgb: readonly [number, number, number]): Color3 {
  return new Color3(rgb[0], rgb[1], rgb[2]);
}
