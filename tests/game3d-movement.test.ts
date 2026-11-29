import { describe, expect, it } from 'vitest';
import { MAX_PITCH, WALK_SPEED, applyLook, keepInBounds, stepPlayer, type PlayerPose } from '../src/game3d/movement';

const bounds = { innerRadius: 2.7, outerRadius: 8.2 };
const start: PlayerPose = { x: 0, z: -7, yaw: 0, pitch: 0 };

describe('walking (WASD)', () => {
  it('forward moves along +z when facing yaw 0, at walking speed', () => {
    const p = stepPlayer(start, { forward: 1, strafe: 0 }, 0.5, bounds);
    expect(p.x).toBeCloseTo(0);
    expect(p.z).toBeCloseTo(-7 + WALK_SPEED * 0.5);
  });

  it('backward and strafing go the right way', () => {
    expect(stepPlayer(start, { forward: -1, strafe: 0 }, 0.25, bounds).z).toBeCloseTo(-7 - WALK_SPEED * 0.25);
    expect(stepPlayer(start, { forward: 0, strafe: 1 }, 0.25, bounds).x).toBeCloseTo(WALK_SPEED * 0.25);
    expect(stepPlayer(start, { forward: 0, strafe: -1 }, 0.25, bounds).x).toBeCloseTo(-WALK_SPEED * 0.25);
  });

  it('forward follows the direction you are facing (turned right by 90 degrees = +x)', () => {
    const turned = { ...start, x: 0, z: -5, yaw: Math.PI / 2 };
    const p = stepPlayer(turned, { forward: 1, strafe: 0 }, 0.25, bounds);
    expect(p.x).toBeCloseTo(WALK_SPEED * 0.25);
    expect(p.z).toBeCloseTo(-5, 5);
  });

  it('walking diagonally is not faster than walking straight', () => {
    const straight = stepPlayer(start, { forward: 1, strafe: 0 }, 0.5, bounds);
    const diagonal = stepPlayer(start, { forward: 1, strafe: 1 }, 0.5, bounds);
    const straightDistance = Math.hypot(straight.x - start.x, straight.z - start.z);
    const diagonalDistance = Math.hypot(diagonal.x - start.x, diagonal.z - start.z);
    expect(diagonalDistance).toBeCloseTo(straightDistance);
  });

  it('does not depend on frame rate: two half steps equal one whole step', () => {
    const whole = stepPlayer(start, { forward: 1, strafe: 0 }, 0.2, bounds);
    const half = stepPlayer(stepPlayer(start, { forward: 1, strafe: 0 }, 0.1, bounds), { forward: 1, strafe: 0 }, 0.1, bounds);
    expect(half.z).toBeCloseTo(whole.z);
  });

  it('does nothing with no keys or no time', () => {
    expect(stepPlayer(start, { forward: 0, strafe: 0 }, 1, bounds)).toBe(start);
    expect(stepPlayer(start, { forward: 1, strafe: 0 }, 0, bounds)).toBe(start);
  });
});

describe('room bounds', () => {
  it('cannot walk through the wall', () => {
    const p = stepPlayer({ ...start, z: -8.1 }, { forward: -1, strafe: 0 }, 2, bounds);
    expect(Math.hypot(p.x, p.z)).toBeLessThanOrEqual(bounds.outerRadius + 1e-9);
  });

  it('cannot walk into the Earth dais', () => {
    let p: PlayerPose = { x: 0, z: -3, yaw: 0, pitch: 0 };
    for (let i = 0; i < 30; i++) p = stepPlayer(p, { forward: 1, strafe: 0 }, 0.1, bounds);
    expect(Math.hypot(p.x, p.z)).toBeGreaterThanOrEqual(bounds.innerRadius - 1e-9);
  });

  it('sliding along the wall is still allowed', () => {
    const p = stepPlayer({ x: 0, z: -8.2, yaw: 0, pitch: 0 }, { forward: 0, strafe: 1 }, 0.3, bounds);
    expect(p.x).toBeGreaterThan(0.5);
    expect(Math.hypot(p.x, p.z)).toBeCloseTo(8.2);
  });

  it('keepInBounds handles the exact centre', () => {
    const p = keepInBounds(0, 0, bounds);
    expect(Math.hypot(p.x, p.z)).toBeCloseTo(bounds.innerRadius);
  });
});

describe('mouse look', () => {
  it('moving the mouse right turns right; moving it down looks down', () => {
    const p = applyLook(start, 100, 50);
    expect(p.yaw).toBeGreaterThan(0);
    expect(p.pitch).toBeGreaterThan(0);
  });

  it('cannot look past straight up or down', () => {
    expect(applyLook(start, 0, 1e6).pitch).toBeCloseTo(MAX_PITCH);
    expect(applyLook(start, 0, -1e6).pitch).toBeCloseTo(-MAX_PITCH);
  });

  it('keeps the turn angle from growing forever', () => {
    let p = start;
    for (let i = 0; i < 1000; i++) p = applyLook(p, 500, 0);
    expect(Math.abs(p.yaw)).toBeLessThan(Math.PI * 2);
  });
});
