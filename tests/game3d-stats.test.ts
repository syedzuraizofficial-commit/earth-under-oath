import { describe, expect, it } from 'vitest';
import {
  BENCHMARK_SECONDS,
  Benchmark,
  WARMUP_SECONDS,
  benchmarkPose,
  formatReport,
  type ReportEnvironment,
} from '../src/game3d/benchmark';
import { earthColorAt } from '../src/game3d/earthColor';
import { FrameStats, meetsFrameTarget } from '../src/game3d/frameStats';
import { LOW_PRESET, renderScaleForTarget } from '../src/game3d/quality';

const bounds = { innerRadius: 2.7, outerRadius: 8.2 };
const env: ReportEnvironment = {
  babylonVersion: '9.35.0',
  renderer: 'Test GPU',
  userAgent: 'TestBrowser/1.0',
  resolution: '1280 x 720',
  preset: 'low',
  loadLevel: 0,
  dateIso: '2026-11-26T00:00:00.000Z',
};

describe('FrameStats', () => {
  it('has no summary before any frames', () => {
    expect(new FrameStats().summary()).toBeNull();
  });

  it('computes average, median, percentiles and worst frame', () => {
    const stats = new FrameStats();
    for (let i = 1; i <= 100; i++) stats.push(i); // 1 ms ... 100 ms
    const s = stats.summary()!;
    expect(s.frames).toBe(100);
    expect(s.avgMs).toBeCloseTo(50.5);
    expect(s.medianMs).toBe(50);
    expect(s.p95Ms).toBe(95);
    expect(s.p99Ms).toBe(99);
    expect(s.worstMs).toBe(100);
    expect(s.avgFps).toBeCloseTo(1000 / 50.5);
  });

  it('ignores bad readings (zero, negative, NaN)', () => {
    const stats = new FrameStats();
    stats.push(0);
    stats.push(-5);
    stats.push(Number.NaN);
    stats.push(16);
    expect(stats.count()).toBe(1);
  });

  it('remembers only the most recent frames when given a capacity', () => {
    const stats = new FrameStats(3);
    [10, 20, 30, 40, 50].forEach((ms) => stats.push(ms));
    expect(stats.summary()!.frames).toBe(3);
    expect(stats.summary()!.avgMs).toBeCloseTo(40);
  });

  it('target check: 95% of frames must be 33.3 ms or faster for 30 FPS', () => {
    const good = new FrameStats();
    for (let i = 0; i < 95; i++) good.push(16.7);
    for (let i = 0; i < 5; i++) good.push(80); // 5% slow frames are allowed
    expect(meetsFrameTarget(good.summary()!, 30)).toBe(true);

    const bad = new FrameStats();
    for (let i = 0; i < 90; i++) bad.push(16.7);
    for (let i = 0; i < 10; i++) bad.push(80); // 10% slow frames are not
    expect(meetsFrameTarget(bad.summary()!, 30)).toBe(false);
  });
});

describe('render scale (aim for 1280 x 720)', () => {
  it('renders at full size on screens no bigger than the target', () => {
    expect(renderScaleForTarget(1280, 720)).toBe(1);
    expect(renderScaleForTarget(800, 600)).toBe(1);
  });

  it('renders fewer pixels on bigger screens', () => {
    expect(renderScaleForTarget(1920, 1080)).toBeCloseTo(1.5);
    expect(renderScaleForTarget(2560, 1440)).toBeCloseTo(2);
    expect(renderScaleForTarget(1280, 1440)).toBeCloseTo(2); // the taller side decides
  });

  it('copes with a zero-sized or missing canvas', () => {
    expect(renderScaleForTarget(0, 0)).toBe(1);
    expect(renderScaleForTarget(Number.NaN, 500)).toBe(1);
    expect(LOW_PRESET.maxWidth).toBe(1280);
    expect(LOW_PRESET.maxHeight).toBe(720);
  });
});

describe('Benchmark', () => {
  it('the scripted camera path always stays inside the walkable ring', () => {
    for (let t = 0; t <= BENCHMARK_SECONDS; t += 0.25) {
      const p = benchmarkPose(t, bounds);
      const r = Math.hypot(p.x, p.z);
      expect(r).toBeGreaterThanOrEqual(bounds.innerRadius);
      expect(r).toBeLessThanOrEqual(bounds.outerRadius);
    }
  });

  it('ignores the warm-up second, then finishes after 15 seconds with a PASS for fast frames', () => {
    const bench = new Benchmark();
    bench.start();
    let result = null;
    let frames = 0;
    while (!result && frames < 10000) {
      frames++;
      result = bench.onFrame(16.7, 40, 7000 + (frames % 50));
    }
    expect(result).not.toBeNull();
    expect(result!.passed).toBe(true);
    expect(result!.seconds).toBeCloseTo(BENCHMARK_SECONDS - WARMUP_SECONDS, 0);
    expect(result!.drawCallsMax).toBe(40);
    expect(result!.trianglesMax).toBe(7049);
    expect(bench.isRunning()).toBe(false);
  });

  it('fails slow frames and does nothing when not running', () => {
    const idle = new Benchmark();
    expect(idle.onFrame(16, 1, 1)).toBeNull();

    const bench = new Benchmark();
    bench.start();
    let result = null;
    for (let i = 0; i < 1000 && !result; i++) result = bench.onFrame(50, 10, 100); // 20 FPS
    expect(result!.passed).toBe(false);
  });

  it('can be stopped part-way', () => {
    const bench = new Benchmark();
    bench.start();
    bench.onFrame(100, 1, 1);
    bench.stop();
    expect(bench.isRunning()).toBe(false);
  });

  it('the report states the result, the environment and the budgets', () => {
    const bench = new Benchmark();
    bench.start();
    let result = null;
    while (!result) result = bench.onFrame(20, 55, 48000);
    const text = formatReport(result, env);
    expect(text).toContain('EARTH UNDER OATH: 3D SPIKE BENCHMARK');
    expect(text).toContain('Babylon.js: 9.35.0');
    expect(text).toContain('Graphics: Test GPU');
    expect(text).toContain('Draw calls (max): 55');
    expect(text).toContain('Visible triangles (max): 48000');
    expect(text).toContain('PASS');
    expect(text).not.toContain('WARNING');
  });

  it('warns loudly when the numbers come from software rendering', () => {
    const bench = new Benchmark();
    bench.start();
    let result = null;
    while (!result) result = bench.onFrame(20, 1, 1);
    const text = formatReport(result, { ...env, renderer: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))' });
    expect(text).toMatch(/WARNING.*software renderer.*NOT real graphics-card performance/);
  });
});

describe('Earth colours', () => {
  it('are repeatable and use ocean, land and ice', () => {
    expect(earthColorAt(0.3, 0.2, 0.9)).toEqual(earthColorAt(0.3, 0.2, 0.9));
    const colours = new Set<string>();
    for (let i = 0; i < 400; i++) {
      const a = i * 2.399963;
      const y = 1 - (2 * (i + 0.5)) / 400;
      const r = Math.sqrt(1 - y * y);
      colours.add(earthColorAt(Math.cos(a) * r, y, Math.sin(a) * r).join(','));
    }
    expect(colours.size).toBe(3);
  });
});
