// A 15-second scripted fly-through that measures frame times, so the student can test their own computer.
// Press B in the 3D test room. The result is plain text that can be copied and pasted into the development record.

import { FrameStats, meetsFrameTarget, type FrameSummary } from './frameStats';
import type { PlayerPose, RoomBounds } from './movement';

export const BENCHMARK_SECONDS = 15;
export const WARMUP_SECONDS = 1; // the first second is ignored (the graphics card is still preparing shaders)
export const TARGET_FPS = 30;

/** Where the camera is at time t (seconds): a slow circle around the Earth while the view sweeps left and right. */
export function benchmarkPose(t: number, bounds: RoomBounds): PlayerPose {
  const radius = (bounds.innerRadius + bounds.outerRadius) / 2;
  const angle = t * 0.5;
  const x = radius * Math.sin(angle);
  const z = radius * Math.cos(angle);
  const towardCentre = Math.atan2(-x, -z);
  return { x, z, yaw: towardCentre + 0.9 * Math.sin(t * 0.8), pitch: 0.05 };
}

export interface BenchmarkResult {
  summary: FrameSummary;
  passed: boolean;
  drawCallsMax: number;
  trianglesMax: number;
  seconds: number;
}

export class Benchmark {
  private stats = new FrameStats();
  private elapsedSeconds = 0;
  private running = false;
  private drawCallsMax = 0;
  private trianglesMax = 0;

  start(): void {
    this.stats = new FrameStats();
    this.elapsedSeconds = 0;
    this.drawCallsMax = 0;
    this.trianglesMax = 0;
    this.running = true;
  }

  stop(): void {
    this.running = false;
  }

  isRunning(): boolean {
    return this.running;
  }

  /** Seconds since the benchmark started (drives the scripted camera). */
  time(): number {
    return this.elapsedSeconds;
  }

  /** 0 to 1. */
  progress(): number {
    return Math.min(1, this.elapsedSeconds / BENCHMARK_SECONDS);
  }

  /** Call once per frame while running. Returns the result on the frame the benchmark finishes, otherwise null. */
  onFrame(frameMs: number, drawCalls: number, triangles: number): BenchmarkResult | null {
    if (!this.running) return null;
    this.elapsedSeconds += frameMs / 1000;
    if (this.elapsedSeconds >= WARMUP_SECONDS) {
      this.stats.push(frameMs);
      this.drawCallsMax = Math.max(this.drawCallsMax, drawCalls);
      this.trianglesMax = Math.max(this.trianglesMax, triangles);
    }
    if (this.elapsedSeconds < BENCHMARK_SECONDS) return null;

    this.running = false;
    const summary = this.stats.summary();
    if (!summary) return null;
    return {
      summary,
      passed: meetsFrameTarget(summary, TARGET_FPS),
      drawCallsMax: this.drawCallsMax,
      trianglesMax: this.trianglesMax,
      seconds: this.elapsedSeconds - WARMUP_SECONDS,
    };
  }
}

export interface ReportEnvironment {
  babylonVersion: string;
  renderer: string;
  userAgent: string;
  resolution: string;
  preset: string;
  loadLevel: number;
  dateIso: string;
}

const SOFTWARE_RENDERER = /swiftshader|llvmpipe|software|basic render/i;

/** Plain text for pasting into the development record. */
export function formatReport(result: BenchmarkResult, env: ReportEnvironment): string {
  const s = result.summary;
  const fixed = (n: number) => n.toFixed(1);
  const lines = [
    'EARTH UNDER OATH: 3D SPIKE BENCHMARK',
    `Date: ${env.dateIso}`,
    `Babylon.js: ${env.babylonVersion}`,
    `Graphics: ${env.renderer}`,
    `Browser: ${env.userAgent}`,
    `Render size: ${env.resolution}   Preset: ${env.preset}   Extra load level: ${env.loadLevel}`,
    `Frames measured: ${s.frames} over ${fixed(result.seconds)} s`,
    `Average: ${fixed(s.avgFps)} FPS (${fixed(s.avgMs)} ms per frame)`,
    `Median frame: ${fixed(s.medianMs)} ms   Slowest 5%: ${fixed(s.p95Ms)} ms   Slowest 1%: ${fixed(s.p99Ms)} ms   Worst: ${fixed(s.worstMs)} ms`,
    `Draw calls (max): ${result.drawCallsMax}   Visible triangles (max): ${result.trianglesMax}`,
    `Goal: 95% of frames at ${TARGET_FPS} FPS or better (${fixed(1000 / TARGET_FPS)} ms or less): ${result.passed ? 'PASS' : 'FAIL'}`,
  ];
  if (SOFTWARE_RENDERER.test(env.renderer)) {
    lines.push('WARNING: this computer is drawing with a software renderer, so these numbers are NOT real graphics-card performance.');
  }
  return lines.join('\n');
}
