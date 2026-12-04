// First-person controller: keyboard + mouse look with pointer lock.
// It only tracks the player's position and view direction. It does not touch Babylon, so it is easy to test.
//
// Pointer lock = the browser hides the mouse cursor and reports raw mouse movement, which is how first-person games work.
// The browser (not us) releases the lock when the player presses Escape: we just react to the "pointerlockchange" event.

import { applyLook, stepPlayer, type MoveInput, type PlayerPose, type PositionConstraint, type RoomBounds } from './movement';

export interface ControllerOptions {
  canvas: HTMLElement;
  bounds: RoomBounds | PositionConstraint;
  startPose: PlayerPose;
  onLockChange?: ((locked: boolean) => void) | undefined;
  onLockError?: (() => void) | undefined;
  /** Called when the player presses E, or clicks while the mouse is captured. */
  onInteract?: (() => void) | undefined;
}

const FORWARD_KEYS = ['KeyW', 'ArrowUp'];
const BACK_KEYS = ['KeyS', 'ArrowDown'];
const LEFT_KEYS = ['KeyA', 'ArrowLeft'];
const RIGHT_KEYS = ['KeyD', 'ArrowRight'];
const MOVEMENT_KEYS = [...FORWARD_KEYS, ...BACK_KEYS, ...LEFT_KEYS, ...RIGHT_KEYS];

export class FirstPersonController {
  pose: PlayerPose;
  private locked = false;
  private enabled = true;
  private readonly keys = new Set<string>();
  /** Aborting this one object removes every listener we added (see dispose). */
  private readonly listeners = new AbortController();

  constructor(private readonly options: ControllerOptions) {
    this.pose = { ...options.startPose };
    const { canvas } = options;
    const signal = this.listeners.signal;

    canvas.addEventListener('click', () => { if (!this.locked) this.requestLock(); }, { signal });
    canvas.addEventListener('mousedown', (e) => { if (this.locked && e.button === 0) options.onInteract?.(); }, { signal });

    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === canvas;
      if (!this.locked) this.keys.clear(); // stop walking when the mouse is released
      options.onLockChange?.(this.locked);
    }, { signal });
    document.addEventListener('pointerlockerror', () => options.onLockError?.(), { signal });

    document.addEventListener('mousemove', (e) => {
      if (this.locked && this.enabled) this.pose = applyLook(this.pose, e.movementX, e.movementY);
    }, { signal });

    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (this.locked && MOVEMENT_KEYS.includes(e.code)) e.preventDefault(); // stop arrow keys scrolling the page
      if (this.locked && e.code === 'KeyE' && !e.repeat) options.onInteract?.();
    }, { signal });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code), { signal });
    window.addEventListener('blur', () => this.keys.clear(), { signal });
  }

  isLocked(): boolean {
    return this.locked;
  }

  requestLock(): void {
    try {
      // Some browsers return a promise that can fail (for example right after Escape); that is fine, the player can click again.
      const result: unknown = this.options.canvas.requestPointerLock();
      if (result instanceof Promise) result.catch(() => this.options.onLockError?.());
    } catch {
      this.options.onLockError?.();
    }
  }

  releaseLock(): void {
    if (document.pointerLockElement === this.options.canvas) document.exitPointerLock();
  }

  setPose(pose: PlayerPose): void {
    this.pose = pose;
  }

  /** When disabled (for example during the opening story) the player cannot walk or turn the view. */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.keys.clear();
  }

  /** Move according to the keys currently held. Does nothing unless the mouse is captured. */
  update(dt: number): void {
    if (!this.locked || !this.enabled) return;
    const down = (codes: string[]) => (codes.some((c) => this.keys.has(c)) ? 1 : 0);
    const input: MoveInput = {
      forward: down(FORWARD_KEYS) - down(BACK_KEYS),
      strafe: down(RIGHT_KEYS) - down(LEFT_KEYS),
    };
    this.pose = stepPlayer(this.pose, input, dt, this.options.bounds);
  }

  dispose(): void {
    this.listeners.abort();
    this.keys.clear();
    this.releaseLock();
    this.locked = false;
  }
}
