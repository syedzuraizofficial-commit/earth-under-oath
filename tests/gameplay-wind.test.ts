import { describe, expect, it } from 'vitest';
import { DEFAULT_GEOMETRY, WindSim } from '../src/game3d/gameplay/windSim';

function run(fieldOn: boolean, seconds: number, count = 60, seed = 2026) {
  const sim = new WindSim(count, seed);
  let closest = Infinity;
  const c = DEFAULT_GEOMETRY.centre;
  for (let i = 0; i < seconds * 30; i++) {
    sim.step(1 / 30, fieldOn);
    sim.particles.forEach((p) => {
      if (!p.leaky) closest = Math.min(closest, Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z));
    });
  }
  return { sim, closest };
}

describe('the solar wind model (a simplified teaching picture)', () => {
  it('with the field on, the field turns most of the wind aside, but not all of it (it is not a perfect shield)', () => {
    const { sim } = run(true, 120);
    expect(sim.spawned).toBeGreaterThan(200);
    expect(sim.erosionFraction()).toBeGreaterThan(0.01);
    expect(sim.erosionFraction()).toBeLessThan(0.2); // measured 0.10 to 0.15 across seeds
  });

  it('with the field off, far more of the wind reaches the air', () => {
    const on = run(true, 120).sim.erosionFraction();
    const off = run(false, 120).sim.erosionFraction();
    expect(off).toBeGreaterThan(0.4); // measured about 0.55 across seeds
    expect(off).toBeGreaterThan(on * 3); // measured 3.7 to 5.4 times more
  });

  it('with the field on, particles that are turned aside never get inside the field shell', () => {
    const { closest } = run(true, 60);
    expect(closest).toBeGreaterThanOrEqual(DEFAULT_GEOMETRY.shellRadius - 1e-6);
  });

  it('one particle in ten is not turned aside', () => {
    const sim = new WindSim(60);
    expect(sim.particles.filter((p) => p.leaky)).toHaveLength(6);
  });

  it('keeps the same number of particles, and recycles them on the Sun side', () => {
    const { sim } = run(true, 60, 40);
    expect(sim.particles).toHaveLength(40);
    for (const p of sim.particles) {
      expect(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)).toBe(true);
      expect(p.x).toBeLessThanOrEqual(DEFAULT_GEOMETRY.startX + 1e-6);
      expect(p.x).toBeGreaterThanOrEqual(DEFAULT_GEOMETRY.endX - 1);
    }
  });

  it('is repeatable: the same seed gives the same result', () => {
    expect(run(true, 40, 60, 7).sim.erosionFraction()).toBe(run(true, 40, 60, 7).sim.erosionFraction());
  });

  it('step() reports how many particles reached the air in that step, and never moves backwards in time', () => {
    const sim = new WindSim(60);
    let total = 0;
    for (let i = 0; i < 1200; i++) total += sim.step(1 / 30, false);
    expect(total).toBe(sim.eroded);
    expect(sim.step(0, false)).toBe(0);
  });
});
