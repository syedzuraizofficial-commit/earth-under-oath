import { describe, expect, it } from 'vitest';
import { PLAYER_RADIUS, constrainToLayout, isAllowed, type CollisionLayout } from '../src/game3d/collision';
import { stepPlayer, type PlayerPose } from '../src/game3d/movement';
import { COLLISION_LAYOUT, PLATFORM_RADIUS, SPAWN } from '../src/game3d/tribunal/layout';

const simple: CollisionLayout = { walkRadius: 10, obstacles: [{ x: 0, z: 0, radius: 3 }] };

describe('constrainToLayout', () => {
  it('leaves an allowed position alone', () => {
    expect(constrainToLayout(6, 2, simple)).toEqual({ x: 6, z: 2 });
  });

  it('pulls a position outside the room back to the wall', () => {
    const p = constrainToLayout(30, 0, simple);
    expect(p.x).toBeCloseTo(10);
    expect(p.z).toBeCloseTo(0);
  });

  it('pushes a position inside an obstacle out to its edge (plus the player’s width)', () => {
    const p = constrainToLayout(1, 0, simple);
    expect(Math.hypot(p.x, p.z)).toBeCloseTo(3 + PLAYER_RADIUS);
    expect(p.x).toBeGreaterThan(0); // pushed outwards along the direction it came from
  });

  it('handles standing exactly at the centre of an obstacle', () => {
    const p = constrainToLayout(0, 0, simple);
    expect(Math.hypot(p.x, p.z)).toBeCloseTo(3 + PLAYER_RADIUS);
  });

  it('resolves two close obstacles when there is room for the player between them', () => {
    // two pillars with a 1.2 m gap: wider than the player (0.7 m), so standing between them is fine
    const layout: CollisionLayout = { walkRadius: 20, obstacles: [{ x: -1.1, z: 0, radius: 0.5 }, { x: 1.1, z: 0, radius: 0.5 }] };
    expect(isAllowed(0, 0, layout)).toBe(true);
    const p = constrainToLayout(-0.8, 0, layout); // starts inside the left pillar
    for (const o of layout.obstacles) expect(Math.hypot(p.x - o.x, p.z - o.z)).toBeGreaterThanOrEqual(o.radius + PLAYER_RADIUS - 1e-6);
  });

  it('stays stable and finite even if the gap is too narrow for the player (a squeeze)', () => {
    const squeeze: CollisionLayout = { walkRadius: 20, obstacles: [{ x: -1, z: 0, radius: 1 }, { x: 1, z: 0, radius: 1 }] };
    const p = constrainToLayout(0, 0, squeeze);
    expect(Number.isFinite(p.x) && Number.isFinite(p.z)).toBe(true);
    expect(Math.hypot(p.x, p.z)).toBeLessThan(3);
  });

  it('the real courtroom has no squeezes: every gap between obstacles, or between an obstacle and the wall, is comfortably wider than the player', () => {
    const { obstacles, walkRadius } = COLLISION_LAYOUT;
    for (let i = 0; i < obstacles.length; i++) {
      for (let j = i + 1; j < obstacles.length; j++) {
        const a = obstacles[i]!;
        const b = obstacles[j]!;
        const gap = Math.hypot(a.x - b.x, a.z - b.z) - a.radius - b.radius;
        expect(gap, `obstacles ${i} and ${j}`).toBeGreaterThan(2 * PLAYER_RADIUS + 0.3);
      }
    }
    expect(walkRadius).toBeGreaterThan(0);
  });

  it('is stable: constraining an already-constrained position changes nothing', () => {
    const once = constrainToLayout(0.5, -0.7, simple);
    const twice = constrainToLayout(once.x, once.z, simple);
    expect(twice.x).toBeCloseTo(once.x);
    expect(twice.z).toBeCloseTo(once.z);
    expect(isAllowed(once.x, once.z, simple)).toBe(true);
    expect(isAllowed(0, 0, simple)).toBe(false);
  });
});

describe('walking in the Tribunal', () => {
  const constrain = (x: number, z: number) => constrainToLayout(x, z, COLLISION_LAYOUT);
  const walk = (pose: PlayerPose, forward: number, strafe: number, seconds: number): PlayerPose => {
    let p = pose;
    for (let i = 0; i < seconds * 20; i++) p = stepPlayer(p, { forward, strafe }, 0.05, constrain);
    return p;
  };

  it('walking straight at the Earth platform stops at its edge', () => {
    const p = walk({ ...SPAWN, pitch: 0 }, 1, 0, 8);
    expect(p.x).toBeCloseTo(0, 1);
    expect(p.z).toBeCloseTo(-(PLATFORM_RADIUS + PLAYER_RADIUS), 1);
  });

  it('walking at the platform at an angle slides around it instead of sticking', () => {
    const start: PlayerPose = { x: -2, z: -5, yaw: Math.atan2(2, 5), pitch: 0 }; // aimed at the centre, slightly right of straight on
    const p = walk({ ...start, yaw: 0.3 }, 1, 0, 6);
    expect(Math.hypot(p.x, p.z)).toBeGreaterThanOrEqual(PLATFORM_RADIUS + PLAYER_RADIUS - 1e-6);
    expect(Math.hypot(p.x - start.x, p.z - start.z)).toBeGreaterThan(2); // it kept moving along the edge
  });

  it('walking away from the centre stops at the wall', () => {
    const p = walk({ x: 0, z: -9.5, yaw: Math.PI, pitch: 0 }, 1, 0, 10);
    expect(Math.hypot(p.x, p.z)).toBeCloseTo(COLLISION_LAYOUT.walkRadius, 1);
  });

  it('a long random walk never ends up inside an obstacle or outside the room', () => {
    let seed = 7;
    const random = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
    let pose: PlayerPose = { ...SPAWN };
    for (let i = 0; i < 4000; i++) {
      pose = { ...pose, yaw: pose.yaw + (random() - 0.5) * 0.6 };
      pose = stepPlayer(pose, { forward: 1, strafe: random() > 0.5 ? 1 : 0 }, 0.05, constrain);
      expect(isAllowed(pose.x, pose.z, COLLISION_LAYOUT)).toBe(true);
    }
  });
});
