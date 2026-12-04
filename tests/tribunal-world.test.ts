// Tests the built courtroom using Babylon's headless NullEngine: no graphics card needed.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Ray } from '@babylonjs/core/Culling/ray';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { InteractionSystem } from '../src/game3d/interaction';
import { constrainToLayout, isAllowed } from '../src/game3d/collision';
import { EYE_HEIGHT } from '../src/game3d/movement';
import { PALETTE, hexToRgb } from '../src/game3d/palette';
import { measureStaticBudget } from '../src/game3d/spikeWorld';
import { countDrawBatches } from '../src/game3d/tribunal/build';
import {
  ARBITER_CENTER,
  COLLISION_LAYOUT,
  DOORS,
  DOOR_RADIUS,
  EARTH_CENTER,
  PLATFORM_RADIUS,
  SPAWN,
  doorCenter,
  lookAt,
  pillarPositions,
  polar,
  TABLE_TOP_Y,
} from '../src/game3d/tribunal/layout';
import { inspectableDef } from '../src/game3d/tribunal/state';
import { TRIBUNAL_LOAD_COUNTS, createTribunalWorld, type TribunalWorld } from '../src/game3d/tribunal/world';

let engine: NullEngine;
let world: TribunalWorld;

beforeEach(() => {
  engine = new NullEngine();
  world = createTribunalWorld(engine);
  world.scene.render();
});
afterEach(() => {
  if (!world.scene.isDisposed) world.dispose();
  engine.dispose();
});

const named = (name: string) => world.scene.getMeshByName(name)!;
const cosine = (a: number[], b: number[]) => {
  const dot = a.reduce((s, v, i) => s + v * (b[i] ?? 0), 0);
  return dot / (Math.hypot(...a) * Math.hypot(...b));
};

describe('what the courtroom contains', () => {
  it('has every required element', () => {
    for (const part of ['floor', 'wall', 'dome', 'stars', 'oculusRing', 'ceilingRingOuter', 'platformLow', 'platformHigh', 'loomTop', 'earth', 'earthHalo', 'arbiterEye', 'arbiterTarget', 'arbiterHub']) {
      expect(named(part), part).toBeTruthy();
    }
    expect(world.scene.meshes.filter((m) => /^pillar\d+$/.test(m.name))).toHaveLength(12);
    expect(world.scene.meshes.filter((m) => /^spoke\d+$/.test(m.name))).toHaveLength(12);
    expect(world.scene.meshes.filter((m) => /^arbiterRing\d$/.test(m.name))).toHaveLength(5);
    expect(world.scene.meshes.filter((m) => /^doorSlab-/.test(m.name)).map((m) => m.name).sort()).toEqual(['doorSlab-core-vault', 'doorSlab-first-breath', 'doorSlab-oceans-secret']);
  });

  it('has no leftover debug objects, and nothing stands between the player and the Earth', () => {
    expect(world.scene.meshes.some((m) => /beacon|crystal|debug|pedestal/i.test(m.name))).toBe(false);
  });

  it('places things where the layout says (so the collision matches what the player sees)', () => {
    pillarPositions().forEach((p, i) => {
      const pillar = named(`pillar${i}`);
      expect(pillar.getAbsolutePosition().x).toBeCloseTo(p.x, 4);
      expect(pillar.getAbsolutePosition().z).toBeCloseTo(p.z, 4);
    });
    for (const door of DOORS) {
      const slab = named(`doorSlab-${door.id}`).getAbsolutePosition();
      const at = polar(door.azimuthDeg, DOOR_RADIUS);
      expect(slab.x).toBeCloseTo(at.x, 3);
      expect(slab.z).toBeCloseTo(at.z, 3);
    }
    expect(named('earth').position.y).toBeCloseTo(EARTH_CENTER.y);
    expect(named('arbiterEye').getAbsolutePosition().y).toBeCloseTo(ARBITER_CENTER.y);
    expect(world.startPose).toEqual(SPAWN);
  });

  it('the player may stand wherever the layout allows, and the constraint matches the layout exactly', () => {
    for (const [x, z] of [[0, -9.5], [3, -8], [-11.5, 4.5], [0, -3], [20, 20]] as const) {
      const a = world.constraint(x, z);
      const b = constrainToLayout(x, z, COLLISION_LAYOUT);
      expect(a.x).toBeCloseTo(b.x);
      expect(a.z).toBeCloseTo(b.z);
    }
  });
});

describe('performance budget', () => {
  it('the real scene is inside the budget: under 35,000 triangles, 70 draw batches and 16 materials', () => {
    const b = measureStaticBudget(world.scene);
    expect(b.triangles).toBeLessThan(35_000);
    expect(b.materials).toBeLessThanOrEqual(16);
    expect(countDrawBatches(world.scene)).toBeLessThanOrEqual(70);
  });

  it('shares shapes: the pillars, beams and door parts are copies (instances), not separate meshes', () => {
    expect(named('pillar0').isAnInstance).toBe(true);
    expect(named('spoke0').isAnInstance).toBe(true);
    expect(world.scene.meshes.filter((m) => m.isAnInstance).length).toBeGreaterThan(60);
    expect(countDrawBatches(world.scene)).toBeLessThan(world.scene.meshes.length / 2);
  });

  it('uses simple lighting: three lights, no shadows, no post-processing, no particles, no glow layer', () => {
    expect(world.scene.lights.length).toBeLessThanOrEqual(3);
    for (const light of world.scene.lights) expect(light.getShadowGenerators()).toBeNull();
    expect(world.scene.postProcesses).toHaveLength(0);
    expect(world.scene.particleSystems).toHaveLength(0);
    expect(world.scene.effectLayers).toHaveLength(0);
  });

  it('freezes everything that never moves; only the Earth, its rings and the Arbiter rings animate', () => {
    const before = new Map(world.scene.meshes.map((m) => [m.name, `${m.rotation.x},${m.rotation.y},${m.rotation.z}`]));
    world.update(1);
    const moved = world.scene.meshes.filter((m) => `${m.rotation.x},${m.rotation.y},${m.rotation.z}` !== before.get(m.name)).map((m) => m.name).sort();
    expect(moved).toEqual(['arbiterRing0', 'arbiterRing1', 'arbiterRing2', 'arbiterRing3', 'arbiterRing4', 'earth', 'earthRingCopper', 'earthRingPatina']);
    for (const name of ['floor', 'wall', 'dome', 'doorSlab-core-vault', 'loomTop', 'platformLow']) expect(named(name).isWorldMatrixFrozen, name).toBe(true);
  });

  it('extra load levels add test spheres: level 2 reaches about the 50,000 triangle / 100 draw call ceiling', () => {
    const base = measureStaticBudget(world.scene);
    world.setLoadLevel(1);
    expect(measureStaticBudget(world.scene).meshes).toBe(base.meshes + TRIBUNAL_LOAD_COUNTS[1]!);
    world.setLoadLevel(2);
    const stress = measureStaticBudget(world.scene);
    expect(world.loadLevel()).toBe(2);
    expect(stress.triangles).toBeGreaterThan(45_000);
    expect(stress.triangles).toBeLessThan(60_000);
    expect(countDrawBatches(world.scene)).toBeGreaterThan(85);
    expect(countDrawBatches(world.scene)).toBeLessThan(110);
    world.setLoadLevel(0);
    expect(measureStaticBudget(world.scene).meshes).toBe(base.meshes);
    world.setLoadLevel(9);
    expect(world.loadLevel()).toBe(0);
  });

  it('every drawn mesh has a material (the invisible Arbiter target is the one mesh that is never drawn)', () => {
    for (const m of world.scene.meshes) {
      if (!m.isVisible && !m.hasInstances) continue;
      expect(m.material, m.name).toBeTruthy();
    }
    expect(world.scene.meshes.filter((m) => !m.isVisible && !m.hasInstances).map((m) => m.name)).toEqual(['arbiterTarget']);
  });
});

describe('the six-colour palette', () => {
  it('every palette colour is used, as a material colour or as part of the Earth’s colouring', () => {
    const colours: number[][] = [];
    for (const m of world.scene.materials) {
      const std = m as unknown as { diffuseColor?: { r: number; g: number; b: number }; emissiveColor?: { r: number; g: number; b: number } };
      for (const c of [std.diffuseColor, std.emissiveColor]) if (c && c.r + c.g + c.b > 0) colours.push([c.r, c.g, c.b]);
    }
    const earthColors = named('earth').getVerticesData('color') ?? [];
    for (let i = 0; i < earthColors.length; i += 4) colours.push([earthColors[i]!, earthColors[i + 1]!, earthColors[i + 2]!]);
    for (const [name, hex] of Object.entries(PALETTE)) {
      const target = hexToRgb(hex);
      const best = Math.max(...colours.map((c) => cosine(c, target)));
      expect(best, name).toBeGreaterThan(0.995); // same colour, possibly darker or brighter
    }
  });

  it('the Earth is coloured with ocean, land and ice (palette blue, palette green and parchment)', () => {
    const colours = named('earth').getVerticesData('color')!;
    const seen = new Set<string>();
    for (let i = 0; i < colours.length; i += 4) seen.add(`${colours[i]!.toFixed(2)},${colours[i + 1]!.toFixed(2)},${colours[i + 2]!.toFixed(2)}`);
    expect(seen.size).toBe(3);
  });
});

describe('looking at things', () => {
  function aim(from: { x: number; y?: number; z: number }, to: { x: number; y: number; z: number }) {
    const eye = { x: from.x, y: from.y ?? EYE_HEIGHT, z: from.z };
    const { yaw, pitch } = lookAt(eye, to);
    world.camera.position.set(eye.x, eye.y, eye.z);
    world.camera.rotation.set(pitch, yaw, 0);
    world.scene.render();
  }
  function system() {
    const s = new InteractionSystem();
    for (const { mesh, id } of world.interactables) {
      const def = inspectableDef(id);
      s.register(mesh, { id, prompt: def.prompt, reach: def.reach, activate: () => undefined });
    }
    return s;
  }
  const edge = (azimuth: number) => polar(azimuth, PLATFORM_RADIUS + 0.4);

  it('registers the Earth, the Loom, the Arbiter and the three doors', () => {
    expect([...new Set(world.interactables.map((i) => i.id))].sort()).toEqual(['arbiter', 'door-core-vault', 'door-first-breath', 'door-oceans-secret', 'earth', 'loom']);
    for (const i of world.interactables) expect(i.mesh.isPickable).toBe(true);
  });

  it('the Earth is found from the edge of the platform, but not from the entrance (you must walk up to it)', () => {
    const s = system();
    aim(edge(180), EARTH_CENTER);
    expect(s.update(world.scene, world.camera)?.id).toBe('earth');
    aim(SPAWN, EARTH_CENTER);
    expect(s.update(world.scene, world.camera)).toBeNull();
  });

  it('the Loom table is found when looking at it from the platform edge', () => {
    const s = system();
    aim(edge(200), { x: 0, y: TABLE_TOP_Y, z: -1.6 });
    expect(s.update(world.scene, world.camera)?.id).toBe('loom');
  });

  it('each door is found from the wall in front of it', () => {
    const s = system();
    for (const door of DOORS) {
      const stand = polar(door.azimuthDeg, 13.0);
      aim(stand, doorCenter(door));
      expect(s.update(world.scene, world.camera)?.id).toBe(`door-${door.id}`);
    }
  });

  it('the Arbiter can be inspected from anywhere, with a forgiving target (it does not need to be hit exactly)', () => {
    const s = system();
    aim(SPAWN, { x: ARBITER_CENTER.x + 1.5, y: ARBITER_CENTER.y - 1.2, z: ARBITER_CENTER.z }); // a bit off its centre
    expect(s.update(world.scene, world.camera)?.id).toBe('arbiter');
    aim({ x: 9, z: -4 }, ARBITER_CENTER);
    expect(s.update(world.scene, world.camera)?.id).toBe('arbiter');
  });

  it('the invisible Arbiter target is not drawn', () => {
    expect(named('arbiterTarget').isVisible).toBe(false);
    expect(countDrawBatches(world.scene)).toBeLessThanOrEqual(70);
  });

  it('nothing is found when looking at plain wall or floor', () => {
    const s = system();
    aim(SPAWN, { x: 0, y: 0, z: -1 });
    expect(s.update(world.scene, world.camera)).toBeNull();
    aim({ x: 0, z: -11 }, { x: -10, y: 2, z: -9 });
    expect(s.update(world.scene, world.camera)).toBeNull();
  });
});

describe('the Earth is unobstructed', () => {
  it('from every spot the player can stand, looking at the Earth, the first thing hit is the Earth itself', () => {
    let checked = 0;
    for (let azimuth = 0; azimuth < 360; azimuth += 15) {
      for (const radius of [5, 7, 9, 11, 12.9]) {
        const p = polar(azimuth, radius);
        if (!isAllowed(p.x, p.z, COLLISION_LAYOUT)) continue;
        const origin = new Vector3(p.x, EYE_HEIGHT, p.z);
        const toEarth = new Vector3(EARTH_CENTER.x, EARTH_CENTER.y, EARTH_CENTER.z).subtract(origin);
        const ray = new Ray(origin, toEarth.normalizeToNew(), 40);
        const hit = world.scene.pickWithRay(ray, (m) => m.isPickable && m.isEnabled());
        expect(hit?.pickedMesh?.name, `azimuth ${azimuth} radius ${radius}`).toBe('earth');
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(80);
  });
});

describe('lights and the Arbiter', () => {
  it('setLightLevel scales every light, from dark to full', () => {
    const full = world.scene.lights.map((l) => l.intensity);
    world.setLightLevel(0);
    expect(world.scene.lights.every((l) => l.intensity === 0)).toBe(true);
    world.setLightLevel(0.5);
    world.scene.lights.forEach((l, i) => expect(l.intensity).toBeCloseTo(full[i]! * 0.5));
    world.setLightLevel(5);
    world.scene.lights.forEach((l, i) => expect(l.intensity).toBeCloseTo(full[i]!));
  });

  it('the Arbiter’s rings turn faster while it speaks', () => {
    const ring = named('arbiterRing0');
    const start = ring.rotation.y;
    world.update(1);
    const idle = ring.rotation.y - start;
    world.setArbiterSpeaking(true);
    const mid = ring.rotation.y;
    world.update(1);
    expect(ring.rotation.y - mid).toBeGreaterThan(idle * 2);
  });

  it('the Core Vault glow pulses (its door material changes over time)', () => {
    const glow = world.scene.getMaterialByName('doorGlow') as unknown as { emissiveColor: { g: number } };
    world.update(0.3);
    const a = glow.emissiveColor.g;
    world.update(0.7);
    expect(glow.emissiveColor.g).not.toBeCloseTo(a, 3);
  });
});

describe('cleanup', () => {
  it('disposes the scene', () => {
    world.dispose();
    expect(world.scene.isDisposed).toBe(true);
  });
});
