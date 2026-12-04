import { describe, expect, it } from 'vitest';
import { PALETTE, hexToRgb, mixRgb, scaleRgb } from '../src/game3d/palette';
import { EYE_HEIGHT } from '../src/game3d/movement';
import { SPAWN } from '../src/game3d/tribunal/layout';
import { approachShot, shotFor, type CameraShot, type ShotFocus } from '../src/game3d/tribunal/shots';
import { CHARS_PER_SECOND, DialogueRunner, lineSeconds, totalAutoSeconds } from '../src/game3d/tribunal/story';
import { ARBITER_NAME, OPENING_LINES } from '../src/game3d/tribunal/text';

const lines = [
  { speaker: 'A', text: 'x'.repeat(40) }, // 1 s of typing
  { speaker: 'A', text: 'y'.repeat(80) }, // 2 s of typing
];

describe('DialogueRunner', () => {
  it('shows nothing until it is started', () => {
    const r = new DialogueRunner(lines);
    expect(r.view()).toBeNull();
    expect(r.isActive()).toBe(false);
    r.start();
    expect(r.isActive()).toBe(true);
    expect(r.view()?.shownText).toBe('');
    expect(r.view()?.index).toBe(0);
    expect(r.view()?.total).toBe(2);
  });

  it('types the line out at a steady speed', () => {
    const r = new DialogueRunner(lines);
    r.start();
    r.update(0.25);
    expect(r.view()?.shownText).toBe('x'.repeat(Math.floor(0.25 * CHARS_PER_SECOND)));
    expect(r.view()?.fullyShown).toBe(false);
    r.update(1);
    expect(r.view()?.fullyShown).toBe(true);
    expect(r.view()?.shownText).toBe(lines[0]!.text);
  });

  it('advance() first finishes the typing, and the next press moves to the next line', () => {
    const r = new DialogueRunner(lines);
    r.start();
    r.advance();
    expect(r.view()?.fullyShown).toBe(true);
    expect(r.view()?.index).toBe(0);
    r.advance();
    expect(r.view()?.index).toBe(1);
    expect(r.view()?.shownText).toBe('');
  });

  it('finishes after the last line is advanced', () => {
    const r = new DialogueRunner(lines);
    r.start();
    for (let i = 0; i < 4; i++) r.advance();
    expect(r.isFinished()).toBe(true);
    expect(r.isActive()).toBe(false);
    expect(r.view()).toBeNull();
  });

  it('moves on by itself, so a player who presses nothing still sees every line', () => {
    const r = new DialogueRunner(lines);
    r.start();
    const first = lineSeconds(lines[0]!.text);
    r.update(first.typing + first.hold - 0.01);
    expect(r.view()?.index).toBe(0);
    r.update(0.02);
    expect(r.view()?.index).toBe(1);
    r.update(1000);
    expect(r.isFinished()).toBe(true);
  });

  it('skip() ends it immediately, from any point', () => {
    const r = new DialogueRunner(lines);
    r.start();
    r.update(0.3);
    r.skip();
    expect(r.isFinished()).toBe(true);
    r.advance();
    r.update(5);
    expect(r.isFinished()).toBe(true);
  });

  it('ignores advance, skip and update before it starts, and handles an empty script', () => {
    const r = new DialogueRunner(lines);
    r.advance();
    r.skip();
    r.update(10);
    expect(r.isActive()).toBe(false);
    expect(r.isFinished()).toBe(false);
    const empty = new DialogueRunner([]);
    empty.start();
    expect(empty.isFinished()).toBe(true);
  });
});

describe('the opening indictment (pacing for the 10-minute judging window)', () => {
  it('is short: 5 lines, each brief, and about half a minute even if the player presses nothing', () => {
    expect(OPENING_LINES).toHaveLength(5);
    for (const line of OPENING_LINES) {
      expect(line.text.length).toBeLessThanOrEqual(125);
      expect(line.speaker).toBe(ARBITER_NAME);
    }
    const seconds = totalAutoSeconds(OPENING_LINES);
    expect(seconds).toBeGreaterThan(20);
    expect(seconds).toBeLessThan(45);
  });

  it('establishes the setting, the accusation, the central question and the objective within the first minute', () => {
    const all = OPENING_LINES.map((l) => l.text).join(' ');
    expect(OPENING_LINES[0]!.text).toMatch(/Tribunal of Measures/); // setting
    expect(all).toMatch(/charge/); // accusation
    expect(all).toMatch(/why it should be preserved/i); // the central question
    expect(OPENING_LINES[OPENING_LINES.length - 1]!.text).toMatch(/Core Vault/); // objective
    expect(OPENING_LINES[OPENING_LINES.length - 1]!.text).toMatch(/evidence/i);
    expect(totalAutoSeconds(OPENING_LINES)).toBeLessThan(60);
  });

  it('every line has a valid camera focus, and the camera ends on the Core Vault door', () => {
    const valid: ShotFocus[] = ['establish', 'earth', 'arbiter', 'coreDoor', 'player'];
    for (const line of OPENING_LINES) expect(valid).toContain(line.focus);
    expect(OPENING_LINES[OPENING_LINES.length - 1]!.focus).toBe('coreDoor');
  });
});

describe('camera shots', () => {
  const start: CameraShot = shotFor('establish');

  it('every shot has finite numbers, and the final "player" shot is exactly the spawn pose', () => {
    for (const f of ['establish', 'earth', 'arbiter', 'coreDoor', 'player'] as const) {
      for (const v of Object.values(shotFor(f))) expect(Number.isFinite(v)).toBe(true);
    }
    expect(shotFor('player')).toEqual({ x: SPAWN.x, y: EYE_HEIGHT, z: SPAWN.z, yaw: SPAWN.yaw, pitch: SPAWN.pitch });
  });

  it('looking at the Arbiter means looking up and forwards; the Core Vault door is to the left', () => {
    expect(shotFor('arbiter').pitch).toBeLessThan(-0.3);
    expect(shotFor('coreDoor').yaw).toBeLessThan(-0.4);
  });

  it('glides towards the target and arrives', () => {
    const target = shotFor('arbiter');
    let s = start;
    for (let i = 0; i < 600; i++) s = approachShot(s, target, 1 / 60);
    expect(s.x).toBeCloseTo(target.x, 2);
    expect(s.z).toBeCloseTo(target.z, 2);
    expect(s.pitch).toBeCloseTo(target.pitch, 2);
  });

  it('moves the same distance over the same time at any frame rate', () => {
    const target = shotFor('earth');
    let slow = start;
    let fast = start;
    for (let i = 0; i < 6; i++) slow = approachShot(slow, target, 1 / 10); // 0.6 s at 10 FPS
    for (let i = 0; i < 36; i++) fast = approachShot(fast, target, 1 / 60); // 0.6 s at 60 FPS
    expect(slow.z).toBeCloseTo(fast.z, 5);
    expect(slow.pitch).toBeCloseTo(fast.pitch, 5);
  });

  it('turns the short way round (no spinning almost a full circle)', () => {
    const a: CameraShot = { x: 0, y: 1, z: 0, yaw: 3.0, pitch: 0 };
    const b: CameraShot = { ...a, yaw: -3.0 };
    const step = approachShot(a, b, 0.2);
    expect(Math.abs(step.yaw - a.yaw)).toBeLessThan(0.6); // a small move across +-pi, not a 6 radian sweep
  });

  it('does not move at all when no time passes', () => {
    expect(approachShot(start, shotFor('earth'), 0)).toEqual(start);
  });
});

describe('the six-colour palette', () => {
  it('has exactly the six approved colours', () => {
    expect(PALETTE).toEqual({
      midnightInk: '#0B0F19',
      agedCopper: '#B87333',
      copperPatina: '#2A7B6C',
      warmParchment: '#F4EEDC',
      earthBlue: '#1D3557',
      organicGreen: '#2D6A4F',
    });
  });

  it('converts hex to 0-1 channels and mixes and scales colours', () => {
    expect(hexToRgb('#FF0000')).toEqual([1, 0, 0]);
    expect(hexToRgb('#000000')).toEqual([0, 0, 0]);
    expect(hexToRgb('#B87333')[0]).toBeCloseTo(184 / 255);
    expect(mixRgb([0, 0, 0], [1, 1, 1], 0.25)).toEqual([0.25, 0.25, 0.25]);
    expect(scaleRgb([0.5, 0.5, 0.5], 4)).toEqual([1, 1, 1]); // never brighter than white
  });
});
