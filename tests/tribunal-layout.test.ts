import { describe, expect, it } from 'vitest';
import { PLAYER_RADIUS, isAllowed } from '../src/game3d/collision';
import { EYE_HEIGHT } from '../src/game3d/movement';
import {
  ARBITER_CENTER,
  ARBITER_OUTER_RADIUS,
  CHAMBER_RADIUS,
  COLLISION_LAYOUT,
  DOME_RISE,
  DOORS,
  DOOR_HEIGHT,
  DOOR_NUMERAL_TOP,
  EARTH_CENTER,
  EARTH_RADIUS,
  PILLAR_RADIUS,
  PILLAR_RING_RADIUS,
  PLATFORM_RADIUS,
  SPAWN,
  TABLE_RADIUS,
  TABLE_TOP_Y,
  WALK_RADIUS,
  WALL_HEIGHT,
  doorCenter,
  lookAt,
  pillarPositions,
  polar,
} from '../src/game3d/tribunal/layout';
import { inspectableDef } from '../src/game3d/tribunal/state';

const angularGap = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

describe('the chamber layout', () => {
  it('the player spawns inside the room, on allowed ground, facing slightly up towards the Earth', () => {
    expect(isAllowed(SPAWN.x, SPAWN.z, COLLISION_LAYOUT)).toBe(true);
    expect(SPAWN.yaw).toBeCloseTo(0);
    expect(SPAWN.pitch).toBeLessThan(-0.2);
    expect(SPAWN.pitch).toBeGreaterThan(-0.45);
  });

  it('has three doors on the northern arc, numbered 1 to 3, with only the Core Vault available', () => {
    expect(DOORS.map((d) => d.numeral)).toEqual([1, 2, 3]);
    expect(DOORS.map((d) => d.id)).toEqual(['core-vault', 'first-breath', 'oceans-secret']);
    expect(DOORS.filter((d) => d.available).map((d) => d.id)).toEqual(['core-vault']);
  });

  it('all three doors are visible from the spawn point without turning (inside a 100 degree field of view)', () => {
    for (const door of DOORS) {
      const c = doorCenter(door);
      const bearing = Math.atan2(c.x - SPAWN.x, c.z - SPAWN.z);
      expect(Math.abs(bearing)).toBeLessThan((50 * Math.PI) / 180);
    }
  });

  it('has 12 pillars, none in front of a door, with wide gaps the player can walk through', () => {
    const pillars = pillarPositions();
    expect(pillars).toHaveLength(12);
    for (const p of pillars) {
      for (const door of DOORS) expect(angularGap(p.azimuthDeg, door.azimuthDeg)).toBeGreaterThanOrEqual(15);
    }
    const chord = 2 * PILLAR_RING_RADIUS * Math.sin(Math.PI / 12);
    expect(chord - 2 * PILLAR_RADIUS).toBeGreaterThan(2 * PLAYER_RADIUS + 2); // more than 2 m of free space
  });

  it('every door can be reached, and is close enough to inspect, from the wall in front of it', () => {
    for (const door of DOORS) {
      const spot = polar(door.azimuthDeg, WALK_RADIUS);
      expect(isAllowed(spot.x, spot.z, COLLISION_LAYOUT)).toBe(true);
      const c = doorCenter(door);
      const distance = Math.hypot(spot.x - c.x, EYE_HEIGHT - c.y, spot.z - c.z);
      expect(distance).toBeLessThan(inspectableDef(`door-${door.id}`).reach);
    }
  });

  it('the Earth cannot be inspected from the spawn point, but can be from the edge of the platform', () => {
    const reach = inspectableDef('earth').reach;
    const fromSpawn = Math.hypot(SPAWN.x - EARTH_CENTER.x, EYE_HEIGHT - EARTH_CENTER.y, SPAWN.z - EARTH_CENTER.z);
    expect(fromSpawn).toBeGreaterThan(reach);
    for (let azimuth = 0; azimuth < 360; azimuth += 30) {
      const edge = polar(azimuth, PLATFORM_RADIUS + PLAYER_RADIUS + 0.05);
      expect(isAllowed(edge.x, edge.z, COLLISION_LAYOUT)).toBe(true);
      expect(Math.hypot(edge.x - EARTH_CENTER.x, EYE_HEIGHT - EARTH_CENTER.y, edge.z - EARTH_CENTER.z)).toBeLessThan(reach);
    }
  });

  it('the Loom table can be inspected from the edge of the platform', () => {
    const reach = inspectableDef('loom').reach;
    const edge = polar(180, PLATFORM_RADIUS + PLAYER_RADIUS + 0.05);
    const nearestTablePoint = { x: 0, y: TABLE_TOP_Y, z: -TABLE_RADIUS };
    expect(Math.hypot(edge.x - nearestTablePoint.x, EYE_HEIGHT - nearestTablePoint.y, edge.z - nearestTablePoint.z)).toBeLessThan(reach);
  });
});

describe('the Earth is unobstructed', () => {
  it('from anywhere the player can walk, the line to the Earth passes well above the Loom table', () => {
    let checked = 0;
    for (let azimuth = 0; azimuth < 360; azimuth += 15) {
      for (let radius = PLATFORM_RADIUS + 0.7; radius <= WALK_RADIUS; radius += 0.8) {
        const p = polar(azimuth, radius);
        if (!isAllowed(p.x, p.z, COLLISION_LAYOUT)) continue;
        const horizontal = Math.hypot(p.x, p.z);
        const t = (horizontal - TABLE_RADIUS) / horizontal; // how far along the line to the Earth we are at the table's edge
        const heightAtTable = EYE_HEIGHT + (EARTH_CENTER.y - EYE_HEIGHT) * t;
        expect(heightAtTable, `azimuth ${azimuth} radius ${radius}`).toBeGreaterThan(TABLE_TOP_Y + 0.8);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(100);
  });

  it('the Earth floats clear of the table and of the ceiling', () => {
    expect(EARTH_CENTER.y - 1.5).toBeGreaterThan(TABLE_TOP_Y + 1.5);
    expect(EARTH_CENTER.y + 1.5).toBeLessThan(WALL_HEIGHT);
  });

  it('nothing stands between the spawn point and the Earth except the dais and the table below the line of sight', () => {
    const horizontalSpawn = Math.hypot(SPAWN.x, SPAWN.z);
    const t = (horizontalSpawn - PLATFORM_RADIUS) / horizontalSpawn;
    const heightAtPlatformEdge = EYE_HEIGHT + (EARTH_CENTER.y - EYE_HEIGHT) * t;
    expect(heightAtPlatformEdge).toBeGreaterThan(2.5);
  });
});

describe('the Arbiter', () => {
  it('hangs clear above the tops of the doors', () => {
    expect(ARBITER_CENTER.y - ARBITER_OUTER_RADIUS).toBeGreaterThan(DOOR_HEIGHT + 0.3);
  });

  it('fits entirely inside the dome', () => {
    const n = 200;
    for (let i = 0; i < n; i++) {
      // evenly spread points on a sphere around the Arbiter
      const y = 1 - (2 * (i + 0.5)) / n;
      const r = Math.sqrt(1 - y * y);
      const angle = i * 2.399963;
      const px = ARBITER_CENTER.x + Math.cos(angle) * r * ARBITER_OUTER_RADIUS;
      const py = ARBITER_CENTER.y + y * ARBITER_OUTER_RADIUS;
      const pz = ARBITER_CENTER.z + Math.sin(angle) * r * ARBITER_OUTER_RADIUS;
      const horizontal = Math.hypot(px, pz);
      expect(horizontal).toBeLessThan(CHAMBER_RADIUS - 0.5);
      const domeHeight = WALL_HEIGHT + DOME_RISE * Math.sqrt(1 - (horizontal / CHAMBER_RADIUS) ** 2);
      expect(py).toBeLessThan(domeHeight - 0.2);
    }
  });
});

describe('composition seen from the entrance', () => {
  const eye = { x: SPAWN.x, y: EYE_HEIGHT, z: SPAWN.z };
  const elevation = (x: number, y: number, z: number) => (Math.atan2(y - eye.y, Math.hypot(x - eye.x, z - eye.z)) * 180) / Math.PI;

  it('the whole Earth sits above the marks over the north door, so the doors stay readable behind it', () => {
    const north = DOORS.find((d) => d.azimuthDeg === 0)!;
    const c = doorCenter(north);
    const earthBottom = elevation(EARTH_CENTER.x, EARTH_CENTER.y - EARTH_RADIUS, EARTH_CENTER.z);
    const numeralTop = elevation(c.x, DOOR_NUMERAL_TOP, c.z);
    expect(earthBottom).toBeGreaterThan(numeralTop - 0.5);
  });

  it('the Arbiter hangs clearly above the Earth: its lowest edge is at least 3 degrees above the top of the Earth', () => {
    const earthTop = elevation(EARTH_CENTER.x, EARTH_CENTER.y + EARTH_RADIUS, EARTH_CENTER.z);
    const distance = Math.hypot(ARBITER_CENTER.x - eye.x, ARBITER_CENTER.y - eye.y, ARBITER_CENTER.z - eye.z);
    const arbiterCentre = elevation(ARBITER_CENTER.x, ARBITER_CENTER.y, ARBITER_CENTER.z);
    const arbiterRadius = (Math.asin(ARBITER_OUTER_RADIUS / distance) * 180) / Math.PI;
    expect(arbiterCentre - arbiterRadius).toBeGreaterThan(earthTop + 3);
  });

  it('the Arbiter is big in the sky (over 15 degrees across) so it reads as a colossal structure', () => {
    const distance = Math.hypot(ARBITER_CENTER.x - eye.x, ARBITER_CENTER.y - eye.y, ARBITER_CENTER.z - eye.z);
    expect((2 * Math.asin(ARBITER_OUTER_RADIUS / distance) * 180) / Math.PI).toBeGreaterThan(15);
  });

  it('the Earth looks big enough to matter: over 12 degrees across from the entrance', () => {
    const distance = Math.hypot(EARTH_CENTER.x - eye.x, EARTH_CENTER.y - eye.y, EARTH_CENTER.z - eye.z);
    expect((2 * Math.asin(EARTH_RADIUS / distance) * 180) / Math.PI).toBeGreaterThan(12);
  });
});

describe('lookAt', () => {
  it('turns the camera towards a target, with positive pitch meaning "look down"', () => {
    expect(lookAt({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 5 })).toEqual({ yaw: 0, pitch: -0 });
    expect(lookAt({ x: 0, y: 0, z: 0 }, { x: 5, y: 0, z: 0 }).yaw).toBeCloseTo(Math.PI / 2);
    expect(lookAt({ x: 0, y: 2, z: 0 }, { x: 0, y: 0, z: 2 }).pitch).toBeGreaterThan(0); // target below: look down
    expect(lookAt({ x: 0, y: 0, z: 0 }, { x: 0, y: 2, z: 2 }).pitch).toBeLessThan(0); // target above: look up
  });
});
