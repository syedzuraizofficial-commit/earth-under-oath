// The playable world: the courtroom, the working Loom table, and the Core Vault as a real, walkable room.
// Runs on Babylon's NullEngine, so no graphics card is needed.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { InteractionSystem } from '../src/game3d/interaction';
import { measureStaticBudget } from '../src/game3d/spikeWorld';
import { EYE_HEIGHT } from '../src/game3d/movement';
import {
  EXIT_AZIMUTH,
  EXIT_RADIUS,
  STATION_AZIMUTH,
  STATION_RADIUS,
  VAULT_CENTER,
  VAULT_SPAWN,
  vaultLocal,
  vaultWorld,
} from '../src/game3d/gameplay/layout';
import { createPlayWorld, type PlayWorld } from '../src/game3d/gameplay/playWorld';
import { GameSession } from '../src/game3d/gameplay/session';
import { STATIONS } from '../src/game3d/gameplay/vault';
import { COLLISION_LAYOUT, PLATFORM_RADIUS, SPAWN, lookAt, polar } from '../src/game3d/tribunal/layout';

let engine: NullEngine;
let world: PlayWorld;
let session: GameSession;

/** The game as a whole: ready to play (the opening is over), with the world built and a session to drive it. */
function ready(): void {
  session = new GameSession();
  session.startPlaying();
}

beforeEach(() => {
  engine = new NullEngine();
  world = createPlayWorld(engine);
  ready();
  world.scene.render();
});
afterEach(() => {
  if (!world.scene.isDisposed) world.dispose();
  engine.dispose();
});

const named = (name: string) => world.scene.getMeshByName(name)!;

describe('the two rooms live in one scene', () => {
  it('starts in the courtroom with the vault switched off, so only one room is ever drawn', () => {
    expect(world.zone()).toBe('tribunal');
    expect(named('vaultFloor').isEnabled()).toBe(false);
    expect(named('vaultPlanetMesh').isEnabled()).toBe(false);
    expect(named('floor').isEnabled()).toBe(true);
  });

  it('entering the vault switches the courtroom off and the memory on', () => {
    world.setZone('vault');
    expect(world.zone()).toBe('vault');
    expect(named('vaultFloor').isEnabled()).toBe(true);
    expect(named('floor').isEnabled()).toBe(false);
    expect(named('earth').isEnabled()).toBe(false);
    // and back again
    world.setZone('tribunal');
    expect(named('vaultFloor').isEnabled()).toBe(false);
    expect(named('floor').isEnabled()).toBe(true);
  });

  it('the scene stays inside the same budget while the courtroom is on, exactly as before the vault existed', () => {
    const b = measureStaticBudget(world.scene);
    expect(b.triangles).toBeLessThan(35_000);
    expect(b.materials).toBeLessThanOrEqual(17); // one extra: the see-through vault planet
  });

  it('the vault alone is also inside the budget: a second room does not mean twice the cost', () => {
    world.setZone('vault');
    world.scene.render();
    const b = measureStaticBudget(world.scene);
    expect(b.triangles).toBeLessThan(35_000);
  });

  it('the two rooms are far enough apart never to be seen at once', () => {
    const gap = Math.hypot(VAULT_CENTER.x, VAULT_CENTER.z);
    expect(gap).toBeGreaterThan(50);
  });
});

describe('walking into the vault', () => {
  it('the player arrives on allowed ground, facing the planet', () => {
    world.setZone('vault');
    const spawn = world.startPoseFor('vault');
    expect(spawn).toEqual(VAULT_SPAWN);
    const local = { x: spawn.x - VAULT_CENTER.x, z: spawn.z - VAULT_CENTER.z };
    const allowed = world.constraintFor('vault')(spawn.x, spawn.z);
    expect(allowed.x).toBeCloseTo(spawn.x);
    expect(allowed.z).toBeCloseTo(spawn.z);
    expect(Math.hypot(local.x, local.z)).toBeGreaterThan(5);
  });

  it('the courtroom and the vault each keep the player inside their own walls', () => {
    // In the vault the player is pushed back towards the vault centre, never towards the courtroom.
    const stray = world.constraintFor('vault')(VAULT_CENTER.x + 40, VAULT_CENTER.z);
    expect(Math.hypot(stray.x - VAULT_CENTER.x, stray.z - VAULT_CENTER.z)).toBeLessThan(12);
    // In the courtroom the player is kept inside the chamber.
    const court = world.constraintFor('tribunal')(0, -40);
    expect(Math.hypot(court.x, court.z)).toBeLessThan(COLLISION_LAYOUT.walkRadius + 0.01);
  });
});

describe('the Core Vault stations', () => {
  /** Look at a station from the spot a player would stand in, and return what the interaction system found. */
  function aimAt(meshName: string, from: { x: number; z: number }): string | null {
    const mesh = named(meshName);
    const at = mesh.getAbsolutePosition();
    const { yaw, pitch } = lookAt({ x: from.x, y: EYE_HEIGHT, z: from.z }, { x: at.x, y: at.y, z: at.z });
    world.camera.position.set(from.x, EYE_HEIGHT, from.z);
    world.camera.rotation.set(pitch, yaw, 0);
    world.scene.render();
    const s = new InteractionSystem();
    for (const { mesh: m, id } of world.vaultTargets) s.register(m, { id, prompt: () => session.prompt(id), reach: 2.8, activate: () => undefined });
    return s.update(world.scene, world.camera)?.id ?? null;
  }

  it('every station can be found and pressed from allowed ground, in the real 3D scene', () => {
    world.setZone('vault');
    world.scene.render();
    for (const station of STATIONS) {
      // stand between the station and the planet, as close as the field allows
      const stand = vaultWorld(vaultLocal(STATION_AZIMUTH[station.id], STATION_RADIUS - 1.4));
      const allowed = world.constraintFor('vault')(stand.x, stand.z);
      expect(allowed.x, station.id).toBeCloseTo(stand.x);
      expect(allowed.z, station.id).toBeCloseTo(stand.z);
      expect(aimAt(`vaultStation-${station.id}`, stand), station.id).toBe(station.id);
    }
  });

  it('the gate back is found when standing in front of it', () => {
    world.setZone('vault');
    world.scene.render();
    const stand = vaultWorld(vaultLocal(EXIT_AZIMUTH, EXIT_RADIUS - 2.2));
    const allowed = world.constraintFor('vault')(stand.x, stand.z);
    expect(allowed.x).toBeCloseTo(stand.x);
    expect(aimAt('vaultGateTarget', stand)).toBe('vault-exit');
  });

  it('the stations are switched off while the player is in the courtroom, so there is nothing to press by accident', () => {
    for (const { mesh, id } of world.vaultTargets) expect(mesh.isEnabled(), id).toBe(false);
  });

  it('the memory shows what the player has done: the core, the field, the wind and the open gate', () => {
    world.setZone('vault');
    // nothing done yet: no core light, no field rings, no wind
    world.update(1 / 60, session.snapshot());
    expect(named('vaultCore').isVisible).toBe(false);
    expect(named('vaultField0').isVisible).toBe(false);
    expect(named('vaultWind').isVisible).toBe(false);

    session.interact('earth');
    session.interact('door-core-vault');
    for (const station of STATIONS) session.interact(station.id);

    world.update(1 / 60, session.snapshot());
    expect(named('vaultCore').isVisible).toBe(true); // the core was stirred
    expect(named('vaultField0').isVisible).toBe(true); // the field appeared
    expect(named('vaultWind').isVisible).toBe(true); // the aperture was opened
    expect(named('vaultGateGlow').isVisible).toBe(true); // everything done, the gate is open
  });
});

describe('the Loom table works', () => {
  /** Put the player where they can reach the controls and return what is under the crosshair. */
  function aimAtControl(meshName: string): string | null {
    const mesh = named(meshName).getAbsolutePosition();
    const edge = polar(180, PLATFORM_RADIUS + 0.4);
    const { yaw, pitch } = lookAt({ x: edge.x, y: EYE_HEIGHT, z: edge.z }, { x: mesh.x, y: mesh.y, z: mesh.z });
    world.camera.position.set(edge.x, EYE_HEIGHT, edge.z);
    world.camera.rotation.set(pitch, yaw, 0);
    world.scene.render();
    const s = new InteractionSystem();
    for (const { mesh: m, id } of world.loomTargets) s.register(m, { id, prompt: () => session.prompt(id), reach: 3.4, activate: () => undefined });
    return s.update(world.scene, world.camera)?.id ?? null;
  }

  it('the four controls can be found from where the player can stand', () => {
    expect(aimAtControl('loomControl-from')).toBe('loom-from');
    expect(aimAtControl('loomControl-to')).toBe('loom-to');
    expect(aimAtControl('loomControl-dial')).toBe('loom-dial');
    expect(aimAtControl('loomControl-lever')).toBe('loom-lever');
  });

  it('there is no evidence on the table before any is collected', () => {
    world.update(1 / 60, session.snapshot());
    expect(session.snapshot().loom.collected).toHaveLength(0);
    expect(named('loomToken-outer-core').isVisible).toBe(false);
  });

  it('collecting the four pieces of the first pathway puts them on the table, where the player can see them', () => {
    session.interact('earth');
    session.interact('door-core-vault');
    for (const station of STATIONS) session.interact(station.id);
    session.interact('vault-exit');
    world.update(1 / 60, session.snapshot());
    for (const id of ['outer-core', 'magnetic-field', 'solar-wind', 'atmospheric-erosion']) {
      expect(named(`loomToken-${id}`).isVisible, id).toBe(true);
    }
    // Evidence from the other two memories does not exist yet, so it must not appear.
    expect(named('loomToken-oxygenic-photosynthesis').isVisible).toBe(false);
  });

  it('the whole loop can be played through the session and the world together', () => {
    const step = () => world.update(1 / 60, session.snapshot());

    // 1. the courtroom
    expect(session.zone()).toBe('tribunal');
    session.interact('earth');
    session.interact('door-core-vault');
    world.setZone(session.zone());
    step();
    expect(session.zone()).toBe('vault');

    // 2. the memory: four stations, in order
    for (const station of STATIONS) session.interact(station.id);
    step();
    expect(session.evidence()).toHaveLength(4);

    // 3. back to the courtroom with all four
    const back = session.interact('vault-exit');
    expect(back.effects).toEqual([{ kind: 'zone', to: 'tribunal' }]);
    world.setZone(session.zone());
    step();
    expect(named('loomToken-outer-core').isVisible).toBe(true);

    // 4. weave one connection on the table, the way a player would
    const result = weave(session, 'outer-core', 'magnetic-field', 'produces');
    expect(result.ledger?.heading).toBe('Connection confirmed');
    step();
    expect(session.pathwaysComplete()).toHaveLength(0); // one connection is not the whole pathway
  });
});

/** Work the Loom by pressing its controls the way a player would. */
function weave(s: GameSession, from: string, to: string, verb: string) {
  const press = (id: 'loom-from' | 'loom-to' | 'loom-dial', done: () => boolean) => {
    for (let i = 0; i < 20 && !done(); i++) s.interact(id);
  };
  press('loom-from', () => s.snapshot().loom.fromId === from);
  press('loom-to', () => s.snapshot().loom.toId === to);
  let guard = 0;
  while (s.snapshot().loom.verb !== verb && guard++ < 12) s.interact('loom-dial');
  return s.interact('loom-lever');
}

describe('cleanup', () => {
  it('disposes both rooms without complaint', () => {
    world.dispose();
    expect(world.scene.isDisposed).toBe(true);
  });
});

describe('the vault does not disturb what was already there', () => {
  it('the courtroom still has its own things, and the vault added new ones without replacing any', () => {
    expect(world.interactables.map((i) => i.id)).toContain('earth');
    expect(world.interactables.map((i) => i.id)).toContain('door-core-vault');
    expect(world.loomTargets).toHaveLength(4);
    expect(world.vaultTargets).toHaveLength(STATIONS.length + 1);
  });

  it('the courtroom’s own camera limits are unchanged', () => {
    const a = world.constraint(0, -9.5);
    expect(a.x).toBeCloseTo(0);
    expect(a.z).toBeCloseTo(SPAWN.z);
    const held = world.constraint(0, -40);
    expect(Math.hypot(held.x, held.z)).toBeLessThanOrEqual(13.3 + 1e-6);
  });

  it('the vault light is its own, so the courtroom keeps exactly three lights', () => {
    expect(world.scene.lights.filter((l) => l.isEnabled()).length).toBe(3);
    world.setZone('vault');
    expect(world.scene.lights.filter((l) => l.isEnabled()).length).toBe(1);
  });

  it('there is no shadow, post-process, particle system or glow layer anywhere, in either room', () => {
    expect(world.scene.postProcesses).toHaveLength(0);
    expect(world.scene.particleSystems).toHaveLength(0);
    expect(world.scene.effectLayers).toHaveLength(0);
    for (const light of world.scene.lights) expect(light.getShadowGenerators()).toBeNull();
  });

  it('the vault is 100 metres south, so it is never visible from the courtroom door', () => {
    const origin = new Vector3(0, EYE_HEIGHT, -9.5);
    const toVault = new Vector3(VAULT_CENTER.x, 0, VAULT_CENTER.z).subtract(origin);
    expect(toVault.length()).toBeGreaterThan(60);
  });
});
