// @vitest-environment jsdom
// Starts the real 3D game code with Babylon's headless NullEngine (no graphics card) and plays it with simulated input.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { startGame3D, type Game3DHandle } from '../src/game3d/start';
import { START_POSE } from '../src/game3d/spikeWorld';

let container: HTMLElement;
let engine: NullEngine;
let handle: Game3DHandle | null;
let lockedElement: Element | null;
const exitPointerLock = vi.fn();

function begin(options: Parameters<typeof startGame3D>[1] = {}): Game3DHandle {
  handle = startGame3D(container, {
    engineFactory: () => (engine = new NullEngine()),
    autoRun: false,
    ...options,
  });
  return handle;
}
const canvas = () => container.querySelector('canvas')!;
const text = (selector: string) => container.querySelector(selector)?.textContent ?? '';
const hidden = (selector: string) => container.querySelector<HTMLElement>(selector)!.hidden;

/** Pretend the browser granted or released pointer lock (jsdom has no pointer lock of its own). */
function setLock(element: Element | null): void {
  lockedElement = element;
  document.dispatchEvent(new Event('pointerlockchange'));
}
function key(type: 'keydown' | 'keyup', code: string): void {
  window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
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

beforeEach(() => {
  document.body.innerHTML = '<div id="host"></div>';
  container = document.getElementById('host')!;
  lockedElement = null;
  exitPointerLock.mockReset();
  Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => lockedElement });
  Object.defineProperty(document, 'exitPointerLock', { configurable: true, value: exitPointerLock });
  handle = null;
});
afterEach(() => handle?.dispose());

describe('starting', () => {
  it('builds the canvas, crosshair, instructions and a stats readout', () => {
    begin();
    handle!.advanceFrame(16);
    expect(container.querySelector('canvas')).not.toBeNull();
    expect(container.querySelector('.g3d-crosshair')).not.toBeNull();
    expect(text('.g3d-banner')).toMatch(/Click the picture to look around/);
    const readout = text('.g3d-readout');
    for (const label of ['Babylon 9.35.0', 'FPS', 'Draw calls', 'Visible triangles', 'Canvas', 'Scene total', 'Looking at']) {
      expect(readout).toContain(label);
    }
  });

  it('leaves nothing behind and rethrows if the engine cannot start', () => {
    expect(() => startGame3D(container, { engineFactory: () => { throw new Error('no WebGL'); } })).toThrow('no WebGL');
    expect(container.children).toHaveLength(0);
  });

  it('starts the player at the start position', () => {
    begin();
    expect(handle!.getDebugInfo().pose).toEqual(START_POSE);
  });
});

describe('WASD and mouse look', () => {
  it('does not move until the mouse is captured (pointer lock)', () => {
    begin();
    key('keydown', 'KeyW');
    frames(5);
    expect(handle!.getDebugInfo().pose.z).toBeCloseTo(START_POSE.z);
  });

  it('moves forward and back with W and S once captured', () => {
    begin();
    setLock(canvas());
    expect(handle!.getDebugInfo().locked).toBe(true);
    expect(text('.g3d-banner')).toMatch(/Esc releases the mouse/);
    key('keydown', 'KeyW');
    frames(5); // 5 x 0.1 s at 3.2 m/s
    expect(handle!.getDebugInfo().pose.z).toBeCloseTo(START_POSE.z + 1.6, 1);
    key('keyup', 'KeyW');
    key('keydown', 'KeyS');
    frames(5);
    expect(handle!.getDebugInfo().pose.z).toBeCloseTo(START_POSE.z, 1);
  });

  it('strafes with A and D, and arrow keys work too', () => {
    begin();
    setLock(canvas());
    key('keydown', 'KeyD');
    frames(5);
    expect(handle!.getDebugInfo().pose.x).toBeGreaterThan(1);
    key('keyup', 'KeyD');
    key('keydown', 'ArrowLeft');
    frames(10);
    expect(handle!.getDebugInfo().pose.x).toBeLessThan(0);
  });

  it('mouse look turns the view, and the camera follows', () => {
    begin();
    setLock(canvas());
    mouse(200, -100);
    handle!.advanceFrame(16);
    const pose = handle!.getDebugInfo().pose;
    expect(pose.yaw).toBeCloseTo(200 * 0.0022);
    expect(pose.pitch).toBeCloseTo(-100 * 0.0022);
  });

  it('ignores mouse movement when the mouse is not captured', () => {
    begin();
    mouse(500, 500);
    expect(handle!.getDebugInfo().pose.yaw).toBe(0);
  });

  it('releasing the pointer (Escape) stops movement and shows the instructions again', () => {
    begin();
    setLock(canvas());
    key('keydown', 'KeyW');
    frames(2);
    const z = handle!.getDebugInfo().pose.z;
    setLock(null); // what the browser does when Escape is pressed
    expect(handle!.getDebugInfo().locked).toBe(false);
    expect(text('.g3d-banner')).toMatch(/Click the picture to look around/);
    frames(5); // W is still "held", but we must not move
    expect(handle!.getDebugInfo().pose.z).toBeCloseTo(z);
    mouse(300, 0);
    expect(handle!.getDebugInfo().pose.yaw).toBe(0);
  });

  it('cannot walk through the wall', () => {
    begin();
    setLock(canvas());
    key('keydown', 'KeyS');
    frames(40);
    expect(Math.hypot(handle!.getDebugInfo().pose.x, handle!.getDebugInfo().pose.z)).toBeLessThanOrEqual(8.2 + 1e-6);
  });

  it('shows a message if the browser refuses pointer lock', () => {
    begin();
    canvas().click(); // jsdom has no requestPointerLock, which behaves like a refusal
    expect(text('.g3d-message')).toMatch(/did not allow mouse capture/);
  });
});

describe('the interaction target', () => {
  it('shows a prompt when you face the beacon, and E activates it', () => {
    begin();
    setLock(canvas());
    handle!.advanceFrame(16);
    expect(handle!.getDebugInfo().targetId).toBe('beacon');
    expect(hidden('.g3d-prompt')).toBe(false);
    expect(text('.g3d-prompt')).toBe('Press E: activate the beacon');
    expect(text('.g3d-readout')).toContain('Looking at: beacon');

    key('keydown', 'KeyE');
    expect(handle!.getDebugInfo().activations).toBe(1);
    expect(text('.g3d-message')).toBe('Beacon on (activated 1 time)');
    key('keyup', 'KeyE');
    key('keydown', 'KeyE');
    expect(text('.g3d-message')).toBe('Beacon off (activated 2 times)');
  });

  it('a mouse click also activates it while the mouse is captured', () => {
    begin();
    setLock(canvas());
    handle!.advanceFrame(16);
    canvas().dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true }));
    expect(handle!.getDebugInfo().activations).toBe(1);
  });

  it('the prompt disappears and E does nothing when you look away', () => {
    begin();
    setLock(canvas());
    handle!.advanceFrame(16);
    mouse(900, 0); // turn about 113 degrees
    handle!.advanceFrame(16);
    expect(handle!.getDebugInfo().targetId).toBeNull();
    expect(hidden('.g3d-prompt')).toBe(true);
    key('keydown', 'KeyE');
    expect(handle!.getDebugInfo().activations).toBe(0);
  });

  it('E does nothing while the mouse is released', () => {
    begin();
    handle!.advanceFrame(16);
    key('keydown', 'KeyE');
    expect(handle!.getDebugInfo().activations).toBe(0);
  });
});

describe('developer tools', () => {
  it('F3 hides and shows the stats readout', () => {
    begin();
    key('keydown', 'F3');
    expect(hidden('.g3d-readout')).toBe(true);
    key('keydown', 'F3');
    expect(hidden('.g3d-readout')).toBe(false);
  });

  it('L cycles the extra scene load 0, 1, 2, 0', () => {
    begin();
    const levels: number[] = [];
    for (let i = 0; i < 3; i++) {
      key('keydown', 'KeyL');
      levels.push(handle!.getDebugInfo().loadLevel);
    }
    expect(levels).toEqual([1, 2, 0]);
  });

  it('the starting load level can be chosen', () => {
    begin({ loadLevel: 2 });
    expect(handle!.getDebugInfo().loadLevel).toBe(2);
  });

  it('B runs the 15-second benchmark and produces a copyable report, then frees the mouse', () => {
    begin();
    setLock(canvas());
    key('keydown', 'KeyB');
    expect(handle!.getDebugInfo().benchmarkRunning).toBe(true);
    frames(2, 50);
    expect(hidden('.g3d-benchmark-note')).toBe(false);
    frames(320, 50); // 16 seconds of 50 ms frames = 20 FPS, which must FAIL the 30 FPS goal
    expect(handle!.getDebugInfo().benchmarkRunning).toBe(false);
    const report = handle!.lastReport()!;
    expect(report).toContain('EARTH UNDER OATH: 3D SPIKE BENCHMARK');
    expect(report).toContain('FAIL');
    expect(report).toMatch(/Draw calls \(max\): \d+/);
    expect(hidden('.g3d-reportbox')).toBe(false);
    expect((container.querySelector('.g3d-report') as HTMLTextAreaElement).value).toBe(report);
    expect(exitPointerLock).toHaveBeenCalled();
  });

  it('B again stops a running benchmark without a report', () => {
    begin();
    key('keydown', 'KeyB');
    key('keyup', 'KeyB');
    key('keydown', 'KeyB');
    expect(handle!.getDebugInfo().benchmarkRunning).toBe(false);
    expect(handle!.lastReport()).toBeNull();
  });
});

describe('clean shutdown', () => {
  it('disposes the engine, scene and page elements, and releases the mouse', () => {
    begin();
    setLock(canvas());
    handle!.dispose();
    expect(handle!.getDebugInfo().disposed).toBe(true);
    expect(engine.isDisposed).toBe(true);
    expect(container.children).toHaveLength(0);
    expect(exitPointerLock).toHaveBeenCalled();
  });

  it('removes all keyboard, mouse and pointer-lock listeners: nothing reacts after disposal', () => {
    begin();
    const theCanvas = canvas();
    const banner = container.querySelector('.g3d-banner')!;
    setLock(theCanvas);
    handle!.advanceFrame(16); // the player is aiming at the beacon
    expect(handle!.getDebugInfo().targetId).toBe('beacon');
    const bannerBefore = banner.textContent;
    handle!.dispose();

    // If any listener survived, these would move the player, activate the beacon, change the load level or update the banner.
    setLock(null);
    setLock(theCanvas); // the browser locks the mouse again
    key('keydown', 'KeyE');
    key('keyup', 'KeyE');
    theCanvas.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true }));
    key('keydown', 'KeyL');
    key('keydown', 'KeyB');
    key('keydown', 'KeyW');
    mouse(300, 300);
    window.dispatchEvent(new Event('resize'));

    const info = handle!.getDebugInfo();
    expect(info.activations).toBe(0);
    expect(info.loadLevel).toBe(0);
    expect(info.benchmarkRunning).toBe(false);
    expect(info.pose.yaw).toBe(0);
    expect(info.pose.z).toBeCloseTo(START_POSE.z);
    expect(banner.textContent).toBe(bannerBefore); // the banner was not updated by the unlock/lock events after disposal
  });

  it('ignores frames after disposal and can be disposed twice', () => {
    begin();
    handle!.dispose();
    expect(() => handle!.advanceFrame(16)).not.toThrow();
    expect(() => handle!.dispose()).not.toThrow();
  });

  it('can be started again after being disposed (leave and re-enter the room)', () => {
    begin();
    handle!.dispose();
    begin();
    handle!.advanceFrame(16);
    expect(container.querySelectorAll('canvas')).toHaveLength(1);
    expect(handle!.getDebugInfo().disposed).toBe(false);
  });
});
