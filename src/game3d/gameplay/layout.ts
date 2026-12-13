// WHERE THINGS ARE for the new gameplay: the Core Vault (a separate memory chamber far from the courtroom) and the controls on
// the Loom table. Pure numbers, so the geometry can be tested before anything is drawn.
//
// The Core Vault is built in the same 3D scene as the courtroom, but 100 m away to the south, and switched on only while the
// player is inside it. Its own compass: +z is "north", +x is "east" (the Sun's side).

import { PLAYER_RADIUS, constrainToLayout, type Circle, type CollisionLayout } from '../collision';
import { TABLE_TOP_Y, polar } from '../tribunal/layout';
import { exhibit1 } from '../../data/exhibit1';
import type { PathwayId } from '../../loom/types';
import type { StationId } from './vault';

// ---------------------------------------------------------------- the Core Vault
export const VAULT_CENTER = { x: 0, z: -100 } as const;
export const VAULT_FLOOR_RADIUS = 11;
export const VAULT_WALK_RADIUS = 10.2;

/** The planet at the middle of the memory: glowing core, planet, air, and the magnetic field loops around them. */
export const VAULT_PLANET_Y = 2.6;
export const VAULT_CORE_RADIUS = 1.0;
export const VAULT_PLANET_RADIUS = 2.3;
export const VAULT_ATMOSPHERE_RADIUS = 2.6;
export const VAULT_FIELD_RADIUS = 4.2;

export const STATION_RADIUS = 6.6;
export const STATION_BODY = 0.55; // how "fat" a station is for collision
export const STATION_AZIMUTH: Record<StationId, number> = {
  'vault-core': 180, // south, where the player arrives
  'vault-dynamo': 135,
  'vault-aperture': 90, // east, the Sun's side
  'vault-air': 45,
};

/** Where the glowing gate back to the Tribunal stands (north). */
export const EXIT_AZIMUTH = 0;
export const EXIT_RADIUS = 9.3;

export const vaultLocal = (azimuthDeg: number, radius: number) => polar(azimuthDeg, radius);
export const vaultWorld = (local: { x: number; z: number }) => ({ x: local.x + VAULT_CENTER.x, z: local.z + VAULT_CENTER.z });

/** Where the player appears when they step into the memory: behind the first station, facing the planet. */
export const VAULT_SPAWN = { x: VAULT_CENTER.x, z: VAULT_CENTER.z - 9.2, yaw: 0, pitch: -0.12 };

const stationObstacles: Circle[] = (Object.keys(STATION_AZIMUTH) as StationId[]).map((id) => {
  const p = vaultLocal(STATION_AZIMUTH[id], STATION_RADIUS);
  return { x: p.x, z: p.z, radius: STATION_BODY };
});

/** In the vault's own coordinates (centre at 0, 0). The planet and its field are not to be walked into. */
export const VAULT_COLLISION: CollisionLayout = {
  walkRadius: VAULT_WALK_RADIUS,
  obstacles: [{ x: 0, z: 0, radius: VAULT_FIELD_RADIUS + 0.4 }, ...stationObstacles],
};

/** Constrain a position given in world coordinates to the vault floor. */
export function constrainInVault(x: number, z: number): { x: number; z: number } {
  const p = constrainToLayout(x - VAULT_CENTER.x, z - VAULT_CENTER.z, VAULT_COLLISION);
  return vaultWorld(p);
}

/** The benchmark camera circles the planet between these two distances. */
export const VAULT_BENCHMARK_PATH = { innerRadius: 5.6, outerRadius: 9 } as const;

// ---------------------------------------------------------------- the Loom table controls
// Four controls on the side of the table nearest the entrance. The evidence itself is shown on the far side, on arcs that face
// the doors: each pathway of evidence sits on the arc in front of "its" door.
//
// The lever used to stand at (0, -2.0), directly between the player and the dial at (0, -1.1): from the entrance the
// lever was the first thing the crosshair hit, so the dial could not be seen or pressed. It now stands off to the side.
const LOOM_Y = TABLE_TOP_Y;
export const LOOM_FROM = { x: -0.85, y: LOOM_Y, z: -1.55 } as const;
export const LOOM_TO = { x: 0.85, y: LOOM_Y, z: -1.55 } as const;
export const LOOM_DIAL = { x: 0, y: LOOM_Y, z: -1.1 } as const;
export const LOOM_LEVER = { x: 1.25, y: LOOM_Y, z: -1.1 } as const;

const PATHWAY_ARC_AZIMUTH: Record<PathwayId, number> = { geophysical: 300, atmospheric: 0, oceanic: 60 };
const ARC_OFFSETS = [-21, -7, 7, 21];
export const TOKEN_RADIUS = 1.7;
export const TOKEN_Y = LOOM_Y + 0.3;

/** Where a piece of evidence appears on the Loom table once it has been collected. */
export function tokenPosition(fragmentId: string): { x: number; y: number; z: number } {
  const fragment = exhibit1.fragments.find((f) => f.id === fragmentId);
  if (!fragment) throw new Error(`Unknown evidence fragment: ${fragmentId}`);
  const inPathway = exhibit1.fragments.filter((f) => f.pathwayId === fragment.pathwayId);
  const index = inPathway.findIndex((f) => f.id === fragmentId);
  const p = polar(PATHWAY_ARC_AZIMUTH[fragment.pathwayId] + ARC_OFFSETS[index]!, TOKEN_RADIUS);
  return { x: p.x, y: TOKEN_Y, z: p.z };
}

export { PLAYER_RADIUS };
