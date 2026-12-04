// The dialogue player: shows lines one after another with a typewriter effect.
//   - it advances by itself after a short pause, so a player who touches nothing still sees the whole opening;
//   - advance() speeds it up (first finish the typing, then go to the next line);
//   - skip() ends it at once.
// Pure logic: no timers, no screen. The game tells it how much time has passed with update(dt).

export interface DialogueLine {
  speaker: string;
  text: string;
}

export const CHARS_PER_SECOND = 40;
const HOLD_MINIMUM = 1.2; // seconds a finished line stays on screen
const HOLD_PER_CHARACTER = 0.018;

/** How long a line takes to type, and how long it then stays before moving on by itself. */
export function lineSeconds(text: string): { typing: number; hold: number } {
  return { typing: text.length / CHARS_PER_SECOND, hold: HOLD_MINIMUM + text.length * HOLD_PER_CHARACTER };
}

/** How long the whole dialogue takes if the player never presses anything. */
export function totalAutoSeconds(lines: readonly DialogueLine[]): number {
  return lines.reduce((sum, line) => {
    const t = lineSeconds(line.text);
    return sum + t.typing + t.hold;
  }, 0);
}

export interface DialogueView<T extends DialogueLine> {
  line: T;
  index: number;
  total: number;
  shownText: string;
  fullyShown: boolean;
}

type Phase = 'idle' | 'playing' | 'finished';

export class DialogueRunner<T extends DialogueLine = DialogueLine> {
  private phase: Phase = 'idle';
  private index = 0;
  private time = 0; // seconds since the current line started

  constructor(private readonly lines: readonly T[]) {}

  start(): void {
    if (this.lines.length === 0) {
      this.phase = 'finished';
      return;
    }
    this.phase = 'playing';
    this.index = 0;
    this.time = 0;
  }

  isActive(): boolean {
    return this.phase === 'playing';
  }

  isFinished(): boolean {
    return this.phase === 'finished';
  }

  update(dt: number): void {
    if (this.phase !== 'playing' || dt <= 0) return;
    this.time += dt;
    const line = this.lines[this.index];
    if (!line) return;
    const t = lineSeconds(line.text);
    if (this.time >= t.typing + t.hold) this.next();
  }

  /** The player asked to continue: finish typing, or move to the next line. */
  advance(): void {
    if (this.phase !== 'playing') return;
    const line = this.lines[this.index];
    if (!line) return;
    const typing = lineSeconds(line.text).typing;
    if (this.time < typing) this.time = typing;
    else this.next();
  }

  /** End the whole dialogue now. */
  skip(): void {
    if (this.phase === 'playing') this.phase = 'finished';
  }

  view(): DialogueView<T> | null {
    if (this.phase !== 'playing') return null;
    const line = this.lines[this.index];
    if (!line) return null;
    const typing = lineSeconds(line.text).typing;
    const shown = this.time >= typing ? line.text.length : Math.floor(this.time * CHARS_PER_SECOND);
    return {
      line,
      index: this.index,
      total: this.lines.length,
      shownText: line.text.slice(0, shown),
      fullyShown: shown >= line.text.length,
    };
  }

  private next(): void {
    if (this.index + 1 >= this.lines.length) {
      this.phase = 'finished';
    } else {
      this.index += 1;
      this.time = 0;
    }
  }
}
