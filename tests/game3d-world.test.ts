// Tests the 3D room using Babylon's headless NullEngine: no graphics card needed.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { InteractionSystem, REACH } from '../src/game3d/interaction';
import { EYE_HEIGHT } from '../src/game3d/movement';
import {
  LOAD_LEVELS,
  LOAD_MESH_COUNTS,
  ROOM_BOUNDS,
  START_POSE,
  createSpikeWorld,
  measureStaticBudget,
  type SpikeWorld,
} from '../src/game3d/spikeWorld';

let engine: NullEngine;
let world: SpikeWorld;

beforeEach(() => {
  engine = new NullEngine();
  world = createSpikeWorld(engine);
});
afterEach(() => {
  if (!world.scene.isDisposed) world.dispose();
  engine.dispose();
});

function look(x: number, z: number, yaw: number, pitch = 0): void {
  world.camera.position.set(x, EYE_HEIGHT, z);
  world.camera.rotation.set(pitch, yaw, 0);
  world.scene.render(); // updates the camera matrices
}

describe('the room', () => {
  it('builds a circular room with a floating Earth, an interaction target and a first-person camera', () => {
    const names = world.scene.meshes.map((m) => m.name);
    for (const expected of ['floor', 'wall', 'ceiling', 'dais', 'earth', 'beacon', 'pedestal']) expect(names).toContain(expected);
    expect(names.filter((n) => n.startsWith('pillar'))).toHaveLength(8);
    expect(world.earth.position.y).toBeGreaterThan(2); // floating above the dais
    expect(world.scene.activeCamera).toBe(world.camera);
    expect(world.camera.position.y).toBeCloseTo(EYE_HEIGHT);
  });

  it('stays well inside the performance budget at level 0', () => {
    const b = measureStaticBudget(world.scene);
    expect(b.meshes).toBeLessThanOrEqual(25);
    expect(b.materials).toBeLessThanOrEqual(8);
    expect(b.triangles).toBeLessThan(10_000);
  });

  it('uses simple lighting: two lights, no shadows, no post-processing', () => {
    expect(world.scene.lights.length).toBeLessThanOrEqual(3);
    for (const light of world.scene.lights) expect(light.getShadowGenerators()).toBeNull();
    expect(world.scene.postProcesses).toHaveLength(0);
    expect(world.scene.particleSystems).toHaveLength(0);
    expect(world.scene.effectLayers).toHaveLength(0);
  });

  it('the player start and walkable ring are inside the room', () => {
    expect(Math.hypot(START_POSE.x, START_POSE.z)).toBeGreaterThanOrEqual(ROOM_BOUNDS.innerRadius);
    expect(Math.hypot(START_POSE.x, START_POSE.z)).toBeLessThanOrEqual(ROOM_BOUNDS.outerRadius);
  });

  it('animates only a few meshes (Earth, two rings and the beacon)', () => {
    const before = new Map(world.scene.meshes.map((m) => [m.name, `${m.rotation.x},${m.rotation.y},${m.rotation.z}`]));
    world.update(1);
    const moved = world.scene.meshes.filter((m) => `${m.rotation.x},${m.rotation.y},${m.rotation.z}` !== before.get(m.name)).map((m) => m.name);
    expect(moved.sort()).toEqual(['beacon', 'earth', 'ringA', 'ringB']);
  });
});

describe('extra load levels (for testing a computer against the full budget)', () => {
  it('level 2 reaches about 50,000 triangles and about 100 meshes', () => {
    world.setLoadLevel(2);
    const b = measureStaticBudget(world.scene);
    expect(world.loadLevel()).toBe(2);
    expect(b.triangles).toBeGreaterThan(45_000);
    expect(b.triangles).toBeLessThan(60_000);
    expect(b.meshes).toBeGreaterThanOrEqual(90);
    expect(b.meshes).toBeLessThanOrEqual(110);
    expect(b.materials).toBeLessThanOrEqual(8); // extra load shares one material
  });

  it('level 1 is in between, and going back to level 0 removes the extra meshes', () => {
    const base = measureStaticBudget(world.scene).meshes;
    world.setLoadLevel(1);
    expect(measureStaticBudget(world.scene).meshes).toBe(base + LOAD_MESH_COUNTS[1]!);
    world.setLoadLevel(0);
    expect(measureStaticBudget(world.scene).meshes).toBe(base);
    expect(LOAD_LEVELS).toBe(3);
  });

  it('an out-of-range level falls back to 0', () => {
    world.setLoadLevel(7);
    expect(world.loadLevel()).toBe(0);
  });
});

describe('interaction target', () => {
  function setup() {
    const interaction = new InteractionSystem();
    let activated = 0;
    interaction.register(world.beacon, { id: 'beacon', prompt: 'Press E', activate: () => { activated++; return 'done'; } });
    return { interaction, count: () => activated };
  }

  it('is detected when the player faces it from the start position', () => {
    const { interaction } = setup();
    look(START_POSE.x, START_POSE.z, 0);
    expect(interaction.update(world.scene, world.camera)?.id).toBe('beacon');
  });

  it('is not detected when looking away', () => {
    const { interaction } = setup();
    look(START_POSE.x, START_POSE.z, Math.PI / 2);
    expect(interaction.update(world.scene, world.camera)).toBeNull();
    look(START_POSE.x, START_POSE.z, 0, 0.9); // looking at the floor
    expect(interaction.update(world.scene, world.camera)).toBeNull();
  });

  it('has a reach of about 2.5 m: detected from 2.4 m away, not from 3.0 m away', () => {
    const { interaction } = setup();
    look(0, -5 - 2.4, 0);
    expect(interaction.update(world.scene, world.camera)?.id).toBe('beacon');
    look(0, -5 - 3.0, 0);
    expect(interaction.update(world.scene, world.camera)).toBeNull();
    expect(REACH).toBe(2.5);
  });

  it('can be detected from the other side too', () => {
    const { interaction } = setup();
    look(0, -3, Math.PI); // facing -z, towards the beacon
    expect(interaction.update(world.scene, world.camera)?.id).toBe('beacon');
  });

  it('activate() runs the target only while it is targeted', () => {
    const { interaction, count } = setup();
    look(START_POSE.x, START_POSE.z, Math.PI / 2);
    interaction.update(world.scene, world.camera);
    expect(interaction.activate()).toBeNull();
    expect(count()).toBe(0);
    look(START_POSE.x, START_POSE.z, 0);
    interaction.update(world.scene, world.camera);
    expect(interaction.activate()).toBe('done');
    expect(count()).toBe(1);
  });

  it('the Earth blocks the ray, so things behind it cannot be activated', () => {
    const { interaction } = setup();
    interaction.register(world.earth, { id: 'earth', prompt: 'Earth', activate: () => undefined });
    // Stand at the edge of the dais at the height of the Earth and look straight at it.
    world.camera.position.set(0, 2.6, -2.5);
    world.camera.rotation.set(0, 0, 0);
    world.scene.render();
    expect(interaction.update(world.scene, world.camera)?.id).toBe('earth');
    // Another target placed behind the Earth is hidden by it.
    world.beacon.position.set(0, 2.6, 2);
    world.scene.render();
    expect(interaction.update(world.scene, world.camera)?.id).toBe('earth');
  });
});

describe('cleanup', () => {
  it('disposes the scene', () => {
    world.dispose();
    expect(world.scene.isDisposed).toBe(true);
  });
});
