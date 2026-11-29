// Frame-time statistics, used by the on-screen readout and the benchmark.

export interface FrameSummary {
  frames: number;
  avgMs: number;
  medianMs: number;
  p95Ms: number; // 95% of frames were this fast or faster
  p99Ms: number;
  worstMs: number;
  avgFps: number;
}

/** "Nearest rank" percentile of an already-sorted list. */
function percentile(sorted: number[], p: number): number {
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
  return sorted[index] ?? 0;
}

export class FrameStats {
  private readonly times: number[] = [];

  /** capacity = how many recent frames to remember (Infinity = all of them). */
  constructor(private readonly capacity: number = Infinity) {}

  push(ms: number): void {
    if (!Number.isFinite(ms) || ms <= 0) return; // ignore bad readings (e.g. the very first frame)
    this.times.push(ms);
    if (this.times.length > this.capacity) this.times.shift();
  }

  count(): number {
    return this.times.length;
  }

  summary(): FrameSummary | null {
    if (this.times.length === 0) return null;
    const sorted = [...this.times].sort((a, b) => a - b);
    const total = sorted.reduce((sum, t) => sum + t, 0);
    const avgMs = total / sorted.length;
    return {
      frames: sorted.length,
      avgMs,
      medianMs: percentile(sorted, 0.5),
      p95Ms: percentile(sorted, 0.95),
      p99Ms: percentile(sorted, 0.99),
      worstMs: sorted[sorted.length - 1] ?? 0,
      avgFps: 1000 / avgMs,
    };
  }
}

/** The project goal: 95% of frames at the target frame rate or better (30 FPS means 33.3 ms or less). */
export function meetsFrameTarget(summary: FrameSummary, targetFps: number): boolean {
  return summary.p95Ms <= 1000 / targetFps;
}
