// The TRIBUNAL DIRECTOR runs the story side of the courtroom: the title card, the opening indictment, the hand-over to
// the player, the objective, and the short notes shown when something is inspected.
// It contains no Babylon code. Each frame the game calls update(dt) and then simply draws whatever it says.
//
//   card     -> the title card is showing; nothing has started
//   opening  -> the Arbiter reads the indictment while the camera glides around the room
//   handoff  -> a short glide to where the player will stand
//   play     -> the player is free to walk, look and inspect

import { DialogueRunner, type DialogueView } from './story';
import { approachShot, shotFor, type CameraShot } from './shots';
import { createTribunalState, finishOpening, inspect, objectiveFor, type InspectableId, type TribunalState } from './state';
import { OPENING_LINES, type OpeningLine } from './text';

export type DirectorPhase = 'card' | 'opening' | 'handoff' | 'play';

export interface DirectorFrame {
  phase: DirectorPhase;
  /** True once the player may walk and look. */
  playerControl: boolean;
  /** Where the camera is while the opening plays; null once the player has control. */
  shot: CameraShot | null;
  dialogue: DialogueView<OpeningLine> | null;
  /** 1 = black screen, 0 = clear. */
  fade: number;
  /** 0 = very dark, 1 = full light. */
  light: number;
  arbiterSpeaking: boolean;
  objective: string | null;
  /** The short note about whatever was just inspected, or null once it has faded. */
  caption: string | null;
}

export interface DirectorOptions {
  /** For players who prefer less motion: no fade, no slow lighting, and the camera jumps instead of gliding. */
  reducedMotion?: boolean;
}

const FADE_SECONDS = 2.2;
const LIGHT_UP_SECONDS = 5;
const DIM_LIGHT = 0.3; // how bright the room is behind the title card
const HANDOFF_SECONDS = 1.4;

export class TribunalDirector {
  private phase: DirectorPhase = 'card';
  private readonly runner = new DialogueRunner<OpeningLine>(OPENING_LINES);
  private state: TribunalState = createTribunalState();
  private shot: CameraShot = shotFor('establish');
  private openingTime = 0;
  private handoffTime = 0;
  private caption: string | null = null;
  private captionTime = 0;
  private readonly reduced: boolean;

  constructor(options: DirectorOptions = {}) {
    this.reduced = options.reducedMotion ?? false;
  }

  getPhase(): DirectorPhase {
    return this.phase;
  }

  getState(): TribunalState {
    return this.state;
  }

  /** The player pressed "Enter the Tribunal". */
  begin(): void {
    if (this.phase !== 'card') return;
    this.phase = 'opening';
    this.openingTime = 0;
    this.runner.start();
  }

  /** The player asked to continue (E, Space or a click). */
  advance(): void {
    if (this.phase !== 'opening') return;
    this.runner.advance();
    this.moveOnIfFinished(); // advancing past the last line ends the opening at once, not on the next frame
  }

  /** Skip the whole opening and go straight to playing. */
  skip(): void {
    if (this.phase === 'opening' || this.phase === 'handoff') this.enterPlay();
  }

  /** Used by the benchmark: jump to normal play with full light, from any phase. */
  skipToPlay(): void {
    if (this.phase === 'card') this.runner.start();
    this.enterPlay();
  }

  /** Inspect something; returns the short note to show. */
  inspect(id: InspectableId): string {
    if (this.phase !== 'play') return '';
    const result = inspect(this.state, id);
    this.state = result.state;
    this.caption = result.caption;
    this.captionTime = Math.max(5, result.caption.length * 0.05); // long notes stay a little longer
    return result.caption;
  }

  update(dt: number): DirectorFrame {
    if (this.captionTime > 0) {
      this.captionTime -= dt;
      if (this.captionTime <= 0) this.caption = null;
    }

    if (this.phase === 'opening') {
      this.openingTime += dt;
      this.runner.update(dt);
      this.moveOnIfFinished();
      const view = this.runner.view();
      if (this.phase === 'opening' && view) {
        this.shot = approachShot(this.shot, shotFor(view.line.focus), dt, this.reduced ? 50 : 1.1);
      }
    } else if (this.phase === 'handoff') {
      this.handoffTime += dt;
      this.shot = approachShot(this.shot, shotFor('player'), dt, this.reduced ? 50 : 2.2);
      if (this.handoffTime >= HANDOFF_SECONDS || this.reduced) this.enterPlay();
    }

    return this.frame();
  }

  /** What the tests and the debug readout can see. */
  debug(): { phase: DirectorPhase; lineIndex: number | null; inspected: InspectableId[]; objective: string | null } {
    return { phase: this.phase, lineIndex: this.runner.view()?.index ?? null, inspected: [...this.state.inspected], objective: objectiveFor(this.state) };
  }

  private moveOnIfFinished(): void {
    if (this.phase === 'opening' && this.runner.isFinished()) {
      this.phase = 'handoff';
      this.handoffTime = 0;
    }
  }

  private enterPlay(): void {
    this.phase = 'play';
    this.runner.skip();
    this.state = finishOpening(this.state);
    this.shot = shotFor('player');
  }

  private frame(): DirectorFrame {
    const view = this.runner.view();
    const playing = this.phase === 'play';
    const startedAt = this.phase === 'card' ? 0 : this.openingTime;
    const light = playing || this.reduced ? (this.phase === 'card' ? DIM_LIGHT : 1) : this.phase === 'card' ? DIM_LIGHT : this.lightAt(startedAt);
    return {
      phase: this.phase,
      playerControl: playing,
      shot: playing ? null : this.shot,
      dialogue: view,
      fade: this.phase === 'opening' && !this.reduced ? Math.max(0, 1 - this.openingTime / FADE_SECONDS) : 0,
      light: this.phase === 'handoff' ? 1 : light,
      arbiterSpeaking: this.phase === 'opening' && view !== null,
      objective: objectiveFor(this.state),
      caption: this.caption,
    };
  }

  private lightAt(seconds: number): number {
    const t = Math.min(1, seconds / LIGHT_UP_SECONDS);
    const eased = t * t * (3 - 2 * t); // smooth start and finish
    return DIM_LIGHT * 0.6 + (1 - DIM_LIGHT * 0.6) * eased;
  }
}
