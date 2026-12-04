import { describe, expect, it } from 'vitest';
import { TribunalDirector, type DirectorFrame } from '../src/game3d/tribunal/director';
import { SPAWN } from '../src/game3d/tribunal/layout';
import { shotFor } from '../src/game3d/tribunal/shots';
import { CAPTIONS, OBJECTIVES, OPENING_LINES } from '../src/game3d/tribunal/text';
import { totalAutoSeconds } from '../src/game3d/tribunal/story';

/** Run the director forward by `seconds`, in frames of 1/20 s. Returns the last frame. */
function run(d: TribunalDirector, seconds: number): DirectorFrame {
  let f = d.update(0);
  for (let i = 0; i < Math.round(seconds * 20); i++) f = d.update(0.05);
  return f;
}

describe('title card', () => {
  it('waits for the player: dim room, no dialogue, no control, no fade', () => {
    const d = new TribunalDirector();
    const f = run(d, 3);
    expect(f.phase).toBe('card');
    expect(f.playerControl).toBe(false);
    expect(f.dialogue).toBeNull();
    expect(f.light).toBeLessThan(0.5);
    expect(f.fade).toBe(0);
    expect(f.objective).toBeNull();
    expect(f.shot).toEqual(shotFor('establish'));
  });

  it('ignores advance, skip and inspect until the game has started', () => {
    const d = new TribunalDirector();
    d.advance();
    d.skip();
    expect(d.inspect('earth')).toBe('');
    expect(d.getPhase()).toBe('card');
    expect(d.getState().inspected).toEqual([]);
  });
});

describe('the opening', () => {
  it('starts the indictment, fades in from black, and brings the lights up', () => {
    const d = new TribunalDirector();
    d.begin();
    const first = d.update(0);
    expect(first.phase).toBe('opening');
    expect(first.dialogue?.line.text).toBe(OPENING_LINES[0]!.text);
    expect(first.arbiterSpeaking).toBe(true);
    expect(first.playerControl).toBe(false);
    expect(first.fade).toBeCloseTo(1, 1);
    const later = run(d, 1.5);
    expect(later.fade).toBeLessThan(first.fade);
    expect(later.light).toBeGreaterThan(first.light);
    expect(run(d, 4).light).toBeGreaterThan(0.95);
    expect(run(d, 0.5).fade).toBe(0);
  });

  it('the camera glides to the focus of each line, and ends on the Core Vault door', () => {
    const d = new TribunalDirector();
    d.begin();
    const start = d.update(0).shot!;
    run(d, 2);
    expect(d.update(0.05).shot).not.toEqual(start);
    // jump ahead to the last line by pressing "continue" (two presses per line)
    while (d.debug().lineIndex !== OPENING_LINES.length - 1) d.advance();
    expect(d.getPhase()).toBe('opening');
    const f = run(d, 3);
    const target = shotFor('coreDoor');
    expect(f.shot!.yaw).toBeCloseTo(target.yaw, 1);
  });

  it('advancing twice per line (finish typing, then continue) walks through every line, then hands over to the player', () => {
    const d = new TribunalDirector();
    d.begin();
    const seen: number[] = [];
    for (let i = 0; i < 20 && d.getPhase() === 'opening'; i++) {
      seen.push(d.debug().lineIndex ?? -1);
      d.advance();
    }
    expect([...new Set(seen)]).toEqual([0, 1, 2, 3, 4]);
    expect(d.getPhase()).toBe('handoff'); // immediately after the last advance, with no dialogue left
    expect(d.update(0).dialogue).toBeNull();
    const f = run(d, 2);
    expect(f.phase).toBe('play');
    expect(f.playerControl).toBe(true);
    expect(f.shot).toBeNull();
  });

  it('plays to the end by itself, with no input at all, in under 50 seconds', () => {
    const d = new TribunalDirector();
    d.begin();
    let seconds = 0;
    while (d.getPhase() !== 'play' && seconds < 120) {
      d.update(0.05);
      seconds += 0.05;
    }
    expect(d.getPhase()).toBe('play');
    expect(seconds).toBeGreaterThan(20);
    expect(seconds).toBeLessThan(50);
    expect(seconds).toBeLessThan(totalAutoSeconds(OPENING_LINES) + 2); // the hand-over adds only about a second
  });

  it('skip() ends it at once: full light, no fade, player in control, first objective showing', () => {
    const d = new TribunalDirector();
    d.begin();
    run(d, 1);
    d.skip();
    const f = d.update(0);
    expect(f.phase).toBe('play');
    expect(f.light).toBe(1);
    expect(f.fade).toBe(0);
    expect(f.dialogue).toBeNull();
    expect(f.arbiterSpeaking).toBe(false);
    expect(f.objective).toBe(OBJECTIVES.earth);
  });

  it('ignores begin() a second time, and advance() once the player is in control', () => {
    const d = new TribunalDirector();
    d.begin();
    run(d, 2);
    const index = d.debug().lineIndex;
    d.begin();
    expect(d.debug().lineIndex).toBe(index);
    d.skip();
    d.advance();
    expect(d.getPhase()).toBe('play');
  });

  it('skipToPlay() works from the title card too (used by the benchmark)', () => {
    const d = new TribunalDirector();
    d.skipToPlay();
    const f = d.update(0);
    expect(f.phase).toBe('play');
    expect(f.light).toBe(1);
  });

  it('with reduced motion: no fade, full light straight away, and no gliding hand-over', () => {
    const d = new TribunalDirector({ reducedMotion: true });
    d.begin();
    const f = d.update(0.05);
    expect(f.fade).toBe(0);
    expect(f.light).toBe(1);
    d.skip();
    expect(d.update(0).phase).toBe('play');
  });
});

describe('playing', () => {
  function playing(): TribunalDirector {
    const d = new TribunalDirector();
    d.begin();
    d.skip();
    d.update(0);
    return d;
  }

  it('inspecting shows a short note for a few seconds, then it fades away', () => {
    const d = playing();
    expect(d.inspect('earth')).toBe(CAPTIONS.earth);
    expect(d.update(0.05).caption).toBe(CAPTIONS.earth);
    expect(run(d, 3).caption).toBe(CAPTIONS.earth);
    expect(run(d, 8).caption).toBeNull();
  });

  it('a newer note replaces the older one', () => {
    const d = playing();
    d.inspect('earth');
    d.inspect('loom');
    expect(d.update(0.05).caption).toBe(CAPTIONS.loom);
  });

  it('the objective follows what has been inspected', () => {
    const d = playing();
    expect(d.update(0).objective).toBe(OBJECTIVES.earth);
    d.inspect('earth');
    expect(d.update(0).objective).toBe(OBJECTIVES.doors(0));
    d.inspect('door-core-vault');
    d.inspect('door-first-breath');
    d.inspect('door-oceans-secret');
    expect(d.update(0).objective).toBe(OBJECTIVES.coreVault);
  });

  it('reports a debug summary', () => {
    const d = playing();
    d.inspect('arbiter');
    expect(d.debug()).toEqual({ phase: 'play', lineIndex: null, inspected: ['arbiter'], objective: OBJECTIVES.earth });
  });

  it('hands the player the spawn pose as the final camera shot', () => {
    const d = new TribunalDirector();
    d.begin();
    d.advance();
    for (let i = 0; i < 12; i++) d.advance();
    const f = run(d, 1.2);
    expect(f.phase === 'handoff' || f.phase === 'play').toBe(true);
    expect(shotFor('player').z).toBe(SPAWN.z);
  });
});
