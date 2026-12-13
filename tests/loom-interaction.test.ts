import { describe, expect, it } from 'vitest';
import { exhibit1 } from '../src/data/exhibit1';
import {
  chooseVerb,
  clearSelection,
  createUiState,
  submitConnection,
  swapSelection,
  toggleInspect,
  toggleSelect,
  type LoomUiState,
} from '../src/loom/interaction';
import { createProgress, getThesisStatus } from '../src/loom/progress';
import type { VerbId } from '../src/loom/types';

const fresh = () => createUiState(createProgress());

/** Select two fragments, pick a verb and submit, using only the player-facing functions. */
function play(state: LoomUiState, from: string, to: string, verb: VerbId): LoomUiState {
  let s = toggleSelect(state, from);
  s = toggleSelect(s, to);
  s = chooseVerb(s, verb);
  return submitConnection(exhibit1, s);
}

function completeAll(state: LoomUiState, onlyPathways?: string[]): LoomUiState {
  let s = state;
  for (const r of exhibit1.rules) {
    if (onlyPathways && !onlyPathways.includes(r.pathwayId)) continue;
    s = play(s, r.source, r.destination, r.verb);
  }
  return s;
}

describe('inspecting and selecting', () => {
  it('opens one fragment at a time and closes it when clicked again', () => {
    let s = toggleInspect(fresh(), 'outer-core');
    expect(s.inspectedId).toBe('outer-core');
    s = toggleInspect(s, 'solar-wind');
    expect(s.inspectedId).toBe('solar-wind');
    s = toggleInspect(s, 'solar-wind');
    expect(s.inspectedId).toBeNull();
  });

  it('first selection is From, second is To, a third replaces To', () => {
    let s = toggleSelect(fresh(), 'outer-core');
    expect([s.fromId, s.toId]).toEqual(['outer-core', null]);
    s = toggleSelect(s, 'magnetic-field');
    expect([s.fromId, s.toId]).toEqual(['outer-core', 'magnetic-field']);
    s = toggleSelect(s, 'solar-wind');
    expect([s.fromId, s.toId]).toEqual(['outer-core', 'solar-wind']);
  });

  it('selecting a chosen fragment again removes it, and the next pick fills the empty slot', () => {
    let s = toggleSelect(toggleSelect(fresh(), 'outer-core'), 'magnetic-field');
    s = toggleSelect(s, 'outer-core');
    expect([s.fromId, s.toId]).toEqual([null, 'magnetic-field']);
    s = toggleSelect(s, 'solar-wind');
    expect([s.fromId, s.toId]).toEqual(['solar-wind', 'magnetic-field']);
  });

  it('lets the player select fragments from different pathways (the rules decide, not the screen)', () => {
    const s = toggleSelect(toggleSelect(fresh(), 'magnetic-field'), 'biological-oxygen');
    expect([s.fromId, s.toId]).toEqual(['magnetic-field', 'biological-oxygen']);
  });

  it('swap exchanges From and To; clear empties the selection but keeps progress', () => {
    let s = toggleSelect(toggleSelect(fresh(), 'a'), 'b');
    s = swapSelection(s);
    expect([s.fromId, s.toId]).toEqual(['b', 'a']);

    const played = play(fresh(), 'outer-core', 'magnetic-field', 'produces');
    const cleared = clearSelection(toggleSelect(played, 'solar-wind'));
    expect([cleared.fromId, cleared.toId, cleared.verb, cleared.feedback]).toEqual([null, null, null, null]);
    expect(cleared.progress.madeConnections).toEqual(['core-produces-field']);
  });

  it('never changes the old state object', () => {
    const before = fresh();
    toggleSelect(before, 'outer-core');
    chooseVerb(before, 'produces');
    expect(before).toEqual(fresh());
  });
});

describe('submitting a connection', () => {
  it('asks for a complete choice first and changes no progress', () => {
    const s = submitConnection(exhibit1, toggleSelect(fresh(), 'outer-core'));
    expect(s.feedback?.tone).toBe('info');
    expect(s.feedback?.heading).toBe('Not ready yet');
    expect(s.progress.madeConnections).toEqual([]);
  });

  it('a correct connection updates progress, explains why, and clears the selection', () => {
    const s = play(fresh(), 'outer-core', 'magnetic-field', 'produces');
    expect(s.progress.madeConnections).toEqual(['core-produces-field']);
    expect(s.feedback?.tone).toBe('success');
    expect(s.feedback?.heading).toBe('Connection confirmed');
    expect(s.feedback?.text).toMatch(/geodynamo/);
    expect([s.fromId, s.toId, s.verb]).toEqual([null, null, null]);
  });

  it('a wrong verb gives the rule’s own hint, keeps the selection, and changes no progress', () => {
    const rule = exhibit1.rules.find((r) => r.id === 'core-produces-field')!;
    const s = play(fresh(), 'outer-core', 'magnetic-field', 'reactsWith');
    expect(s.feedback?.tone).toBe('error');
    expect(s.feedback?.heading).toBe('Right fragments, wrong relationship');
    expect(s.feedback?.text).toBe(rule.wrongVerbFeedback);
    expect(s.progress.madeConnections).toEqual([]);
    expect([s.fromId, s.toId, s.verb]).toEqual(['outer-core', 'magnetic-field', 'reactsWith']);
  });

  it('the player can fix a wrong verb and then succeed without reselecting', () => {
    const wrong = play(fresh(), 'outer-core', 'magnetic-field', 'reactsWith');
    const right = submitConnection(exhibit1, chooseVerb(wrong, 'produces'));
    expect(right.feedback?.heading).toBe('Connection confirmed');
    expect(right.progress.madeConnections).toEqual(['core-produces-field']);
  });

  it('wrong direction is reported, and swapping fixes it', () => {
    const wrong = play(fresh(), 'magnetic-field', 'outer-core', 'produces');
    expect(wrong.feedback?.heading).toBe('Right fragments, wrong direction');
    const fixed = submitConnection(exhibit1, swapSelection(wrong));
    expect(fixed.feedback?.heading).toBe('Connection confirmed');
  });

  it('an unlinked pair in one pathway gets specific feedback', () => {
    const s = play(fresh(), 'outer-core', 'atmospheric-erosion', 'helpsReduce');
    expect(s.feedback?.heading).toBe('These fragments are not directly linked');
    expect(s.feedback?.text).toMatch(/through the magnetic field/);
    expect(s.progress.madeConnections).toEqual([]);
  });

  it('cross-pathway connections are rejected for every verb', () => {
    for (const verb of exhibit1.verbs.map((v) => v.id)) {
      const s = play(fresh(), 'magnetic-field', 'biological-oxygen', verb);
      expect(s.feedback?.heading).toBe('Different pathways');
      expect(s.feedback?.tone).toBe('error');
      expect(s.feedback?.text).toMatch(/separate lines of evidence/);
      expect(s.progress.madeConnections).toEqual([]);
    }
  });

  it('repeating a correct connection says it is already made and does not count twice', () => {
    const once = play(fresh(), 'outer-core', 'magnetic-field', 'produces');
    const twice = play(once, 'outer-core', 'magnetic-field', 'produces');
    expect(twice.feedback?.heading).toBe('Already connected');
    expect(twice.feedback?.tone).toBe('info');
    expect(twice.progress.madeConnections).toEqual(['core-produces-field']);
  });
});

describe('pathways and the central case', () => {
  it('announces a pathway only when its last connection is made', () => {
    let s = fresh();
    const lines: number[] = [];
    for (const r of exhibit1.rules.filter((x) => x.pathwayId === 'geophysical')) {
      s = play(s, r.source, r.destination, r.verb);
      lines.push(s.feedback!.extraLines.length);
    }
    expect(lines).toEqual([0, 0, 1]);
    expect(s.feedback?.pathwayCompleted).toBe('geophysical');
    expect(s.feedback?.extraLines[0]).toContain('Pathway complete: Geophysical Defense');
  });

  it('completing one or two pathways does not support the thesis', () => {
    const one = completeAll(fresh(), ['oceanic']);
    expect(getThesisStatus(exhibit1, one.progress).supported).toBe(false);
    const two = completeAll(one, ['atmospheric']);
    expect(getThesisStatus(exhibit1, two.progress).supported).toBe(false);
    expect(two.feedback?.thesisSupported).toBe(false);
  });

  it('supports the thesis only when the third pathway is completed', () => {
    const all = completeAll(fresh());
    expect(getThesisStatus(exhibit1, all.progress).supported).toBe(true);
    expect(all.feedback?.thesisSupported).toBe(true);
    expect(all.feedback?.extraLines.some((l) => /central question is now supported/.test(l))).toBe(true);
  });
});
