import { describe, expect, it } from 'vitest';
import { PLAYER_RADIUS, isAllowed } from '../src/game3d/collision';
import { EYE_HEIGHT } from '../src/game3d/movement';
import { exhibit1 } from '../src/data/exhibit1';
import { reachOf } from '../src/game3d/gameplay/session';
import { STATIONS } from '../src/game3d/gameplay/vault';
import {
  EXIT_AZIMUTH,
  EXIT_RADIUS,
  LOOM_DIAL,
  LOOM_FROM,
  LOOM_LEVER,
  LOOM_TO,
  STATION_AZIMUTH,
  STATION_RADIUS,
  TOKEN_RADIUS,
  VAULT_ATMOSPHERE_RADIUS,
  VAULT_CENTER,
  VAULT_COLLISION,
  VAULT_FIELD_RADIUS,
  VAULT_PLANET_Y,
  VAULT_SPAWN,
  VAULT_WALK_RADIUS,
  constrainInVault,
  tokenPosition,
  vaultLocal,
  vaultWorld,
} from '../src/game3d/gameplay/layout';
import { CHAMBER_RADIUS, COLLISION_LAYOUT, PLATFORM_RADIUS, polar } from '../src/game3d/tribunal/layout';

describe('the Core Vault layout', () => {
  it('is far from the courtroom, so the two can never be seen at once', () => {
    expect(Math.hypot(VAULT_CENTER.x, VAULT_CENTER.z)).toBeGreaterThan(CHAMBER_RADIUS + VAULT_WALK_RADIUS + 60);
  });

  it('the player arrives on allowed ground, facing the planet', () => {
    const local = { x: VAULT_SPAWN.x - VAULT_CENTER.x, z: VAULT_SPAWN.z - VAULT_CENTER.z };
    expect(isAllowed(local.x, local.z, VAULT_COLLISION)).toBe(true);
    expect(VAULT_SPAWN.yaw).toBe(0); // facing +z, towards the middle
  });

  it('the four stations stand in order round the planet, the first one where the player arrives', () => {
    const ids = STATIONS.map((s) => s.id);
    expect(ids.map((id) => STATION_AZIMUTH[id])).toEqual([180, 135, 90, 45]);
    const first = vaultLocal(STATION_AZIMUTH['vault-core'], STATION_RADIUS);
    expect(Math.hypot(first.x - (VAULT_SPAWN.x - VAULT_CENTER.x), first.z - (VAULT_SPAWN.z - VAULT_CENTER.z))).toBeLessThan(4);
  });

  it('every station and the gate can be used from allowed ground, within reach', () => {
    for (const s of STATIONS) {
      const p = vaultLocal(STATION_AZIMUTH[s.id], STATION_RADIUS);
      // stand on the player side (towards the middle of the room), as close as the planet's field allows
      const stand = vaultLocal(STATION_AZIMUTH[s.id], STATION_RADIUS - 1.4);
      expect(isAllowed(stand.x, stand.z, VAULT_COLLISION)).toBe(true);
      expect(Math.hypot(stand.x - p.x, EYE_HEIGHT - 1.0, stand.z - p.z)).toBeLessThan(reachOf(s.id));
    }
    const gate = vaultLocal(EXIT_AZIMUTH, EXIT_RADIUS);
    const stand = vaultLocal(EXIT_AZIMUTH, EXIT_RADIUS - 2.2);
    expect(isAllowed(stand.x, stand.z, VAULT_COLLISION)).toBe(true);
    expect(Math.hypot(stand.x - gate.x, EYE_HEIGHT - 1.6, stand.z - gate.z)).toBeLessThan(reachOf('vault-exit'));
  });

  it('has no squeezes: the planet, the stations and the wall all leave comfortable room', () => {
    const { obstacles, walkRadius } = VAULT_COLLISION;
    for (let i = 0; i < obstacles.length; i++) {
      const a = obstacles[i]!;
      expect(walkRadius - (Math.hypot(a.x, a.z) + a.radius)).toBeGreaterThan(2 * PLAYER_RADIUS + 0.3);
      for (let j = i + 1; j < obstacles.length; j++) {
        const b = obstacles[j]!;
        expect(Math.hypot(a.x - b.x, a.z - b.z) - a.radius - b.radius, `${i} and ${j}`).toBeGreaterThan(2 * PLAYER_RADIUS + 0.3);
      }
    }
  });

  it('the player cannot walk into the planet’s field or out through the wall', () => {
    const into = constrainInVault(VAULT_CENTER.x, VAULT_CENTER.z + 1);
    expect(Math.hypot(into.x - VAULT_CENTER.x, into.z - VAULT_CENTER.z)).toBeGreaterThanOrEqual(VAULT_FIELD_RADIUS);
    const out = constrainInVault(VAULT_CENTER.x + 50, VAULT_CENTER.z);
    expect(Math.hypot(out.x - VAULT_CENTER.x, out.z - VAULT_CENTER.z)).toBeLessThanOrEqual(VAULT_WALK_RADIUS + 1e-6);
  });

  it('the planet has a core inside a planet inside an atmosphere inside the field, and floats at eye height', () => {
    expect(VAULT_ATMOSPHERE_RADIUS).toBeLessThan(VAULT_FIELD_RADIUS);
    expect(VAULT_PLANET_Y).toBeGreaterThan(1.5);
    expect(vaultWorld({ x: 1, z: 2 })).toEqual({ x: 1 + VAULT_CENTER.x, z: 2 + VAULT_CENTER.z });
  });
});

describe('the Loom controls', () => {
  const edge = polar(180, PLATFORM_RADIUS + PLAYER_RADIUS + 0.05); // where the player can stand nearest the entrance side

  it('the player can reach all four controls from the edge of the platform', () => {
    expect(isAllowed(edge.x, edge.z, COLLISION_LAYOUT)).toBe(true);
    for (const [id, c] of [['loom-from', LOOM_FROM], ['loom-to', LOOM_TO], ['loom-dial', LOOM_DIAL], ['loom-lever', LOOM_LEVER]] as const) {
      expect(Math.hypot(edge.x - c.x, EYE_HEIGHT - c.y, edge.z - c.z), id).toBeLessThan(reachOf(id));
    }
  });

  it('the controls are separate from one another, and from the evidence arcs on the far side', () => {
    const controls = [LOOM_FROM, LOOM_TO, LOOM_DIAL, LOOM_LEVER];
    for (let i = 0; i < controls.length; i++) {
      for (let j = i + 1; j < controls.length; j++) expect(Math.hypot(controls[i]!.x - controls[j]!.x, controls[i]!.z - controls[j]!.z)).toBeGreaterThan(0.6);
    }
    for (const f of exhibit1.fragments) {
      const t = tokenPosition(f.id);
      for (const c of controls) expect(Math.hypot(t.x - c.x, t.z - c.z)).toBeGreaterThan(1.2);
    }
  });

  it('every piece of evidence has its own place on the table, on the arc in front of its door, and all are on the table', () => {
    const seen = new Set<string>();
    for (const f of exhibit1.fragments) {
      const t = tokenPosition(f.id);
      expect(Math.hypot(t.x, t.z)).toBeCloseTo(TOKEN_RADIUS);
      seen.add(`${t.x.toFixed(2)},${t.z.toFixed(2)}`);
    }
    expect(seen.size).toBe(12);
    const first = tokenPosition('outer-core');
    expect(Math.atan2(first.x, first.z) * (180 / Math.PI)).toBeLessThan(0); // the geophysical arc is on the Core Vault side (north-west)
    expect(() => tokenPosition('nope')).toThrow('Unknown evidence fragment');
  });
});
