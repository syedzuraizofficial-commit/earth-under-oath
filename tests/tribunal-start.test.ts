// @vitest-environment jsdom
// Plays the real courtroom runtime with Babylon's headless NullEngine and simulated keyboard, mouse and pointer lock.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { startGame3D, type Game3DHandle } from '../src/game3d/start';
import { SPAWN } from '../src/game3d/tribunal/layout';
import { CAPTIONS, OBJECTIVES, OPENING_LINES, ARBITER_NAME } from '../src/game3d/tribunal/text';
import { OBJECTIVE } from '../src/game3d/gameplay/text';

let container: HTMLElement;
let engine: NullEngine;
let handle: Game3DHandle | null;
let lockedElement: Element | null;
const exitPointerLock = vi.fn();

function begin(options: Parameters<typeof startGame3D>[1] = {}): Game3DHandle {
  handle = startGame3D(container, { world: 'tribunal', engineFactory: () => (engine = new NullEngine()), autoRun: false, ...options });
  return handle;
}
const text = (selector: string) => container.querySelector(selector)?.textContent ?? '';
const hidden = (selector: string) => container.querySelector<HTMLElement>(selector)!.hidden;
const canvas = () => container.querySelector('canvas')!;
const info = () => handle!.getDebugInfo();
const tribunal = () => info().tribunal!;

function setLock(element: Element | null): void {
  lockedElement = element;
  document.dispatchEvent(new Event('pointerlockchange'));
}
function key(type: 'keydown' | 'keyup', code: string): void {
  window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
}
function press(code: string): void {
  key('keydown', code);
  key('keyup', code);
}
function mouse(dx: number, dy: number): void {
  const e = new MouseEvent('mousemove');
  Object.defineProperty(e, 'movementX', { value: dx });
  Object.defineProperty(e, 'movementY', { value: dy });
  document.dispatchEvent(e);
}
function frames(count: number, ms = 100): void {
  for (let i = 0; i < count; i++) handle!.advanceFrame(ms);
}
const startGame = () => container.querySelector<HTMLButtonElement>('.g3d-card-button')!.click();
function skipOpening(): void {
  startGame();
  press('Enter');
  frames(1);
}

beforeEach(() => {
  document.body.innerHTML = '<div id="host"></div>';
  container = document.getElementById('host')!;
  lockedElement = null;
  exitPointerLock.mockReset();
  Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => lockedElement });
  // A browser that grants pointer lock straight away, and releases it on request.
  Object.defineProperty(HTMLCanvasElement.prototype, 'requestPointerLock', {
    configurable: true,
    value(this: HTMLCanvasElement) {
      setLock(this);
    },
  });
  Object.defineProperty(document, 'exitPointerLock', {
    configurable: true,
    value: () => {
      exitPointerLock();
      setLock(null);
    },
  });
  handle = null;
});
afterEach(() => handle?.dispose());

describe('the title card', () => {
  it('shows the title, subtitle and start button, with the room dim behind it and no developer clutter', () => {
    begin();
    handle!.advanceFrame(16);
    expect(hidden('.g3d-startcard')).toBe(false);
    expect(text('.g3d-card-title')).toBe('EARTH UNDER OATH');
    expect(text('.g3d-card-subtitle')).toBe('The Case for a Living World');
    expect(text('.g3d-card-button')).toBe('Enter the Tribunal');
    expect(hidden('.g3d-dialogue')).toBe(true);
    expect(hidden('.g3d-readout')).toBe(true);
    expect(hidden('.g3d-hint')).toBe(true);
    expect(tribunal().phase).toBe('card');
    expect(tribunal().light).toBeLessThan(0.5);
  });

  it('does not let the player walk or look until the game has started', () => {
    begin();
    setLock(canvas());
    key('keydown', 'KeyW');
    mouse(300, 0);
    frames(10);
    expect(info().pose.z).toBeCloseTo(SPAWN.z);
    expect(info().pose.yaw).toBeCloseTo(SPAWN.yaw);
  });
});

describe('the opening', () => {
  it('pressing the button hides the card, starts the indictment and captures the mouse', () => {
    begin();
    startGame();
    expect(hidden('.g3d-startcard')).toBe(true);
    expect(tribunal().phase).toBe('opening');
    expect(info().locked).toBe(true);
    frames(2);
    expect(hidden('.g3d-dialogue')).toBe(false);
    expect(text('.g3d-speaker')).toBe(ARBITER_NAME);
    expect(text('.g3d-dialogue-hint')).toBe('E / Space / click: continue     Enter: skip');
    expect(tribunal().speaking).toBe(true);
  });

  it('types the first line out, then fills in the whole line', () => {
    begin();
    startGame();
    frames(1, 50);
    const early = text('.g3d-dialogue-text');
    expect(early.length).toBeLessThan(OPENING_LINES[0]!.text.length);
    frames(40, 100);
    expect(text('.g3d-dialogue-text')).toBe(OPENING_LINES[0]!.text.slice(0, text('.g3d-dialogue-text').length));
    expect(text('.g3d-dialogue-text').length).toBeGreaterThan(early.length);
  });

  it('E, Space and a mouse click each continue the dialogue (finish the typing, then the next line)', () => {
    begin();
    startGame();
    frames(1);
    press('KeyE'); // finishes typing
    frames(1);
    expect(text('.g3d-dialogue-text')).toBe(OPENING_LINES[0]!.text);
    press('KeyE'); // next line
    frames(1);
    expect(tribunal().lineIndex).toBe(1);
    press('Space');
    press('Space');
    frames(1);
    expect(tribunal().lineIndex).toBe(2);
    canvas().dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true }));
    canvas().dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true }));
    frames(1);
    expect(tribunal().lineIndex).toBe(3);
  });

  it('E also continues when the mouse is not captured (after pressing Esc)', () => {
    begin();
    startGame();
    setLock(null);
    frames(1);
    press('KeyE');
    press('KeyE');
    frames(1);
    expect(tribunal().lineIndex).toBe(1);
  });

  it('the player cannot walk, turn or inspect during the opening, and no prompt appears', () => {
    begin();
    startGame();
    key('keydown', 'KeyW');
    mouse(400, -200);
    frames(10);
    expect(info().pose.z).toBeCloseTo(SPAWN.z);
    expect(info().pose.yaw).toBeCloseTo(SPAWN.yaw);
    expect(info().targetId).toBeNull();
    expect(hidden('.g3d-prompt')).toBe(true);
    expect(info().activations).toBe(0);
  });

  it('even while the camera looks straight at the Arbiter during the opening, nothing can be inspected and no prompt shows', () => {
    begin();
    startGame();
    frames(1);
    while (tribunal().lineIndex !== 2) press('KeyE'); // line 3 is spoken while the camera faces the Arbiter
    frames(40, 100); // let the camera glide round to it
    expect(tribunal().phase).toBe('opening');
    expect(info().targetId).toBeNull();
    expect(hidden('.g3d-prompt')).toBe(true);
    expect(info().activations).toBe(0);
  });

  it('the lights come up and the fade clears during the opening', () => {
    begin();
    startGame();
    frames(1, 50);
    const first = tribunal();
    frames(60, 100);
    expect(tribunal().light).toBeGreaterThan(first.light);
    expect(tribunal().light).toBeGreaterThan(0.95);
    expect(tribunal().fade).toBe(0);
    expect(container.querySelector<HTMLElement>('.g3d-fade')!.style.opacity).toBe('0');
  });

  it('Enter skips the whole opening: the player is in control at the spawn point with the first objective showing', () => {
    begin();
    skipOpening();
    expect(tribunal().phase).toBe('play');
    expect(hidden('.g3d-dialogue')).toBe(true);
    expect(hidden('.g3d-objective')).toBe(false);
    expect(text('.g3d-objective')).toBe(OBJECTIVES.earth);
    expect(info().pose).toEqual(SPAWN);
    expect(tribunal().light).toBe(1);
    expect(tribunal().speaking).toBe(false);
  });

  it('plays to the end by itself if the player does nothing, then hands over control', () => {
    begin();
    startGame();
    for (let i = 0; i < 600 && tribunal().phase !== 'play'; i++) handle!.advanceFrame(100);
    expect(tribunal().phase).toBe('play');
    expect(info().pose).toEqual(SPAWN);
    expect(text('.g3d-objective')).toBe(OBJECTIVES.earth);
  });

  it('reduced motion: no fade and full light from the first frame', () => {
    begin({ reducedMotion: true });
    startGame();
    frames(1, 50);
    expect(tribunal().fade).toBe(0);
    expect(tribunal().light).toBe(1);
  });
});

describe('exploring', () => {
  it('W A S D move the player, mouse look turns the view', () => {
    begin();
    skipOpening();
    key('keydown', 'KeyD');
    frames(5);
    key('keyup', 'KeyD');
    expect(info().pose.x).toBeGreaterThan(1);
    const yaw = info().pose.yaw;
    mouse(200, 0);
    expect(info().pose.yaw).toBeGreaterThan(yaw);
  });

  it('walking straight at the Earth stops at the edge of its platform', () => {
    begin();
    skipOpening();
    key('keydown', 'KeyW');
    frames(100, 50);
    const p = info().pose;
    expect(Math.hypot(p.x, p.z)).toBeGreaterThanOrEqual(3.8 + 0.35 - 0.02);
    expect(Math.hypot(p.x, p.z)).toBeLessThan(3.8 + 0.35 + 0.1);
  });

  it('cannot walk out through the wall or between the pillars into the wall', () => {
    begin();
    skipOpening();
    key('keydown', 'KeyS');
    frames(100, 50);
    expect(Math.hypot(info().pose.x, info().pose.z)).toBeLessThanOrEqual(13.3 + 1e-6);
    mouse(1500, 0); // turn about 190 degrees to face the other way
    key('keyup', 'KeyS');
    key('keydown', 'KeyW');
    frames(200, 50);
    expect(Math.hypot(info().pose.x, info().pose.z)).toBeLessThanOrEqual(13.3 + 1e-6);
  });

  it('walking up to the Earth shows its prompt, E inspects it, and the objective moves on', () => {
    begin();
    skipOpening();
    mouse(0, -50); // look a little higher as you approach
    expect(info().targetId).toBeNull();
    key('keydown', 'KeyW');
    for (let i = 0; i < 80 && info().targetId !== 'earth'; i++) handle!.advanceFrame(50);
    key('keyup', 'KeyW');
    expect(info().targetId).toBe('earth');
    expect(text('.g3d-prompt')).toBe('E · Inspect the Earth');
    press('KeyE');
    handle!.advanceFrame(16);
    expect(text('.g3d-message')).toBe(CAPTIONS.earth);
    expect(hidden('.g3d-message')).toBe(false);
    expect(tribunal().inspected).toEqual(['earth']);
    // The session now owns the objective: looking at the Earth opens the way to the Core Vault.
    expect(text('.g3d-objective')).toBe(OBJECTIVE.enterVault);
  });

  it('the inspection note fades away after a few seconds', () => {
    begin();
    skipOpening();
    mouse(0, -50);
    key('keydown', 'KeyW');
    for (let i = 0; i < 80 && info().targetId !== 'earth'; i++) handle!.advanceFrame(50);
    key('keyup', 'KeyW');
    press('KeyE');
    handle!.advanceFrame(16);
    expect(hidden('.g3d-message')).toBe(false);
    frames(120, 100); // 12 seconds
    expect(hidden('.g3d-message')).toBe(true);
  });

  it('looking up at the Arbiter shows "Face the Arbiter", from the entrance, without walking', () => {
    begin();
    skipOpening();
    mouse(0, -250);
    handle!.advanceFrame(16);
    expect(info().targetId).toBe('arbiter');
    expect(text('.g3d-prompt')).toBe('E · Face the Arbiter');
    press('KeyE');
    handle!.advanceFrame(16);
    expect(text('.g3d-message')).toBe(CAPTIONS.arbiter);
    expect(text('.g3d-objective')).toBe(OBJECTIVES.earth); // inspecting the Arbiter does not change the goal
  });

  it('a mouse click also inspects what you are looking at', () => {
    begin();
    skipOpening();
    mouse(0, -250);
    handle!.advanceFrame(16);
    canvas().dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true }));
    expect(tribunal().inspected).toEqual(['arbiter']);
  });

  it('shows no prompt when looking at nothing', () => {
    begin();
    skipOpening();
    mouse(0, 300); // look at the floor
    handle!.advanceFrame(16);
    expect(info().targetId).toBeNull();
    expect(hidden('.g3d-prompt')).toBe(true);
  });
});

describe('releasing the mouse (Esc)', () => {
  it('stops movement and looking, shows the instructions again, and resumes when the mouse is captured again', () => {
    begin();
    skipOpening();
    key('keydown', 'KeyW');
    frames(2, 50);
    const z = info().pose.z;
    setLock(null); // what the browser does when Esc is pressed
    expect(info().locked).toBe(false);
    expect(text('.g3d-banner')).toMatch(/Click the picture to look around/);
    frames(10, 50);
    expect(info().pose.z).toBeCloseTo(z);
    mouse(300, 0);
    expect(info().pose.yaw).toBeCloseTo(SPAWN.yaw);
    setLock(canvas());
    expect(text('.g3d-banner')).toMatch(/Esc releases the mouse/);
    key('keydown', 'KeyW');
    frames(4, 50);
    expect(info().pose.z).toBeGreaterThan(z);
  });

  it('shows a message if the browser refuses to capture the mouse', () => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'requestPointerLock', { configurable: true, value: () => { throw new Error('denied'); } });
    begin();
    startGame();
    frames(1);
    expect(text('.g3d-message')).toMatch(/did not allow mouse capture/);
  });
});

describe('developer tools in the courtroom', () => {
  it('F3 shows the readout with the story phase and the courtroom name', () => {
    begin();
    skipOpening();
    key('keydown', 'F3');
    handle!.advanceFrame(16);
    expect(hidden('.g3d-readout')).toBe(false);
    expect(text('.g3d-readout')).toMatch(/tribunal/);
    expect(text('.g3d-readout')).toContain('Story phase: play');
    expect(text('.g3d-readout')).toMatch(/up to \d+ draw batches/);
  });

  it('L cycles the extra scene load and says so', () => {
    begin();
    skipOpening();
    const levels: number[] = [];
    for (let i = 0; i < 3; i++) {
      press('KeyL');
      levels.push(info().loadLevel);
    }
    expect(levels).toEqual([1, 2, 0]);
    handle!.advanceFrame(16);
    expect(text('.g3d-message')).toBe('Extra scene load level 0 of 2');
  });

  it('B from the title card jumps to full light and runs the benchmark, then reports it', () => {
    begin();
    handle!.advanceFrame(16);
    press('KeyB');
    expect(tribunal().phase).toBe('play');
    expect(hidden('.g3d-startcard')).toBe(true);
    expect(info().benchmarkRunning).toBe(true);
    frames(330, 50);
    expect(info().benchmarkRunning).toBe(false);
    const report = handle!.lastReport()!;
    expect(report).toContain('EARTH UNDER OATH: 3D SPIKE BENCHMARK');
    expect(report).toContain('low (tribunal)');
    expect(report).toMatch(/Extra load level: 0/);
    expect(report).toMatch(/Draw calls \(max\): \d+/);
    expect(hidden('.g3d-reportbox')).toBe(false);
  });

  it('the benchmark camera path stays on allowed ground while it runs', () => {
    begin();
    press('KeyB');
    for (let i = 0; i < 100; i++) {
      handle!.advanceFrame(100);
      const p = info().pose;
      expect(Math.hypot(p.x, p.z)).toBeGreaterThan(3.8 + 0.35);
      expect(Math.hypot(p.x, p.z)).toBeLessThan(12.5);
    }
  });
});

describe('clean shutdown', () => {
  it('disposing during the opening releases everything', () => {
    begin();
    startGame();
    frames(5);
    handle!.dispose();
    expect(info().disposed).toBe(true);
    expect(engine.isDisposed).toBe(true);
    expect(container.children).toHaveLength(0);
    expect(exitPointerLock).toHaveBeenCalled();
  });

  it('nothing reacts after disposal: keys, mouse, pointer lock and shortcuts are all ignored', () => {
    begin();
    skipOpening();
    handle!.dispose();
    key('keydown', 'KeyW');
    key('keydown', 'KeyE');
    key('keydown', 'KeyL');
    key('keydown', 'KeyB');
    key('keydown', 'Enter');
    mouse(500, 500);
    setLock(canvas());
    expect(info().activations).toBe(0);
    expect(info().loadLevel).toBe(0);
    expect(info().benchmarkRunning).toBe(false);
    expect(info().pose).toEqual(SPAWN);
  });

  it('can be disposed twice, and started again (leave and re-enter)', () => {
    begin();
    handle!.dispose();
    expect(() => handle!.dispose()).not.toThrow();
    begin();
    handle!.advanceFrame(16);
    expect(container.querySelectorAll('canvas')).toHaveLength(1);
    expect(tribunal().phase).toBe('card');
  });

  it('the Back to Title button calls onExit', () => {
    const onExit = vi.fn();
    begin({ onExit });
    [...container.querySelectorAll('button')].find((b) => b.textContent === 'Back to Title')!.click();
    expect(onExit).toHaveBeenCalledOnce();
  });
});
