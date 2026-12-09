// A fade to black, a change behind the dark, and a fade back in: used to step between the courtroom and a memory.
// Pure timing logic. The caller says what to do in the dark, and draws the fade amount it returns each frame.

export class Transition {
  private phase: 'idle' | 'out' | 'in' = 'idle';
  private time = 0;
  private change: (() => void) | null = null;

  constructor(
    private readonly outSeconds = 0.55,
    private readonly inSeconds = 0.8,
  ) {}

  isActive(): boolean {
    return this.phase !== 'idle';
  }

  /** Start a transition. `change` runs once, when the screen is fully dark. Ignored if one is already running. */
  begin(change: () => void): boolean {
    if (this.phase !== 'idle') return false;
    this.phase = 'out';
    this.time = 0;
    this.change = change;
    return true;
  }

  /** Advance by dt seconds. Returns how dark the screen should be: 0 = clear, 1 = black. */
  update(dt: number): number {
    if (this.phase === 'idle') return 0;
    this.time += Math.max(0, dt);
    if (this.phase === 'out') {
      if (this.time < this.outSeconds) return this.time / this.outSeconds;
      this.change?.();
      this.change = null;
      this.phase = 'in';
      this.time = 0;
      return 1;
    }
    if (this.time >= this.inSeconds) {
      this.phase = 'idle';
      return 0;
    }
    return 1 - this.time / this.inSeconds;
  }
}
