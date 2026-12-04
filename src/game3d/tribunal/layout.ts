// WHERE EVERYTHING IS in the Tribunal of Measures. Pure numbers, no Babylon, so the layout can be tested.
//
// Compass: +z is "north" (the Arbiter's side), the player enters from the south. "Azimuth" is a compass angle in degrees:
// 0 = north, 90 = east, 180 = south, 270 = west. Distances are in metres.

import { PLAYER_RADIUS, type Circle, type CollisionLayout } from '../collision';
import { EYE_HEIGHT, type PlayerPose } from '../movement';

export const CHAMBER_RADIUS = 14;
export const WALL_HEIGHT = 8;
export const DOME_RISE = 11; // how far the dome rises above the top of the wall (a tall, cathedral-like ceiling)
export const WALK_RADIUS = 13.3; // the player cannot walk further out than this

// The centrepiece: a raised platform, the Loom table on it, and the Earth floating above.
export const PLATFORM_RADIUS = 3.8;
export const PLATFORM_HEIGHT = 0.5;
export const TABLE_RADIUS = 2.4;
export const TABLE_TOP_Y = 1.1;
export const EARTH_CENTER = { x: 0, y: 5.2, z: 0 } as const;
export const EARTH_RADIUS = 1.5;

// The Arbiter hangs high above the Earth: a colossus (about 36 degrees across from the entrance) that still clears the Earth.
export const ARBITER_CENTER = { x: 0, y: 13.5, z: 0 } as const;
export const ARBITER_OUTER_RADIUS = 4.75;

// Pillars ring the room. They stand between the doors, never in front of one.
export const PILLAR_COUNT = 12;
export const PILLAR_RING_RADIUS = 12.2;
export const PILLAR_RADIUS = 0.6;

// The three archive doors, set into the wall. From the south entrance all three can be seen without turning.
export const DOOR_RADIUS = CHAMBER_RADIUS - 0.25; // how far from the centre the door slabs stand
export const DOOR_WIDTH = 3.6;
export const DOOR_HEIGHT = 5;
export const DOOR_NUMERAL_TOP = DOOR_HEIGHT + 1.75; // top of the I / II / III marks above each door

export type DoorId = 'core-vault' | 'first-breath' | 'oceans-secret';

export interface DoorDef {
  id: DoorId;
  numeral: 1 | 2 | 3;
  name: string;
  azimuthDeg: number;
  /** Only the first memory can be opened for now. */
  available: boolean;
}

export const DOORS: readonly DoorDef[] = [
  { id: 'core-vault', numeral: 1, name: 'The Core Vault', azimuthDeg: 300, available: true },
  { id: 'first-breath', numeral: 2, name: 'The First Breath', azimuthDeg: 0, available: false },
  { id: 'oceans-secret', numeral: 3, name: 'The Ocean’s Secret', azimuthDeg: 60, available: false },
];

/** A point on a circle around the centre of the room. */
export function polar(azimuthDeg: number, radius: number): { x: number; z: number } {
  const a = (azimuthDeg * Math.PI) / 180;
  return { x: Math.sin(a) * radius, z: Math.cos(a) * radius };
}

export function doorCenter(door: DoorDef): { x: number; y: number; z: number } {
  const p = polar(door.azimuthDeg, DOOR_RADIUS);
  return { x: p.x, y: DOOR_HEIGHT / 2, z: p.z };
}

/** Pillars sit at 15, 45, 75 ... degrees. The doors are at 300, 0 and 60: always between two pillars. */
export function pillarPositions(): Array<{ azimuthDeg: number; x: number; z: number }> {
  return Array.from({ length: PILLAR_COUNT }, (_, i) => {
    const azimuthDeg = 15 + i * (360 / PILLAR_COUNT);
    return { azimuthDeg, ...polar(azimuthDeg, PILLAR_RING_RADIUS) };
  });
}

/** Where a camera at (x, y, z) must turn to look at (tx, ty, tz). Positive pitch looks DOWN. */
export function lookAt(
  from: { x: number; y: number; z: number },
  to: { x: number; y: number; z: number },
): { yaw: number; pitch: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  return { yaw: Math.atan2(dx, dz), pitch: -Math.atan2(dy, Math.hypot(dx, dz)) };
}

/** Where the player stands when the opening ends: facing the Earth. */
export const SPAWN: PlayerPose = {
  x: 0,
  z: -9.5,
  ...lookAt({ x: 0, y: EYE_HEIGHT, z: -9.5 }, EARTH_CENTER),
};

const obstacles: Circle[] = [
  { x: 0, z: 0, radius: PLATFORM_RADIUS }, // the platform with the Loom table and the Earth above it
  ...pillarPositions().map((p) => ({ x: p.x, z: p.z, radius: PILLAR_RADIUS })),
];

/** The benchmark camera circles the platform between these two distances from the centre. */
export const BENCHMARK_PATH = { innerRadius: 4.5, outerRadius: 10.5 } as const;

export const COLLISION_LAYOUT: CollisionLayout = { walkRadius: WALK_RADIUS, obstacles };

export { PLAYER_RADIUS };
