import { describe, expect, it } from 'vitest';
import { exhibit1 } from '../src/data/exhibit1';
import { attemptConnection, createProgress, getLoomSnapshot, getPathwayStatus, getThesisStatus } from '../src/loom/progress';
import type { LoomProgress, PathwayId } from '../src/loom/types';

/** Make every correct connection in one pathway, returning the final progress. */
function completePathway(progress: LoomProgress, id: PathwayId): LoomProgress {
  let p = progress;
  for (const r of exhibit1.rules.filter((x) => x.pathwayId === id)) {
    p = attemptConnection(exhibit1, p, { source: r.source, destination: r.destination, verb: r.verb }).progress;
  }
  return p;
}

describe('pathway progression (AC5)', () => {
  it('starts with nothing complete and the thesis unsupported', () => {
    const snap = getLoomSnapshot(exhibit1, createProgress());
    expect(snap.pathways.every((p) => !p.complete && p.connectionsMade === 0 && p.connectionsRequired === 3)).toBe(true);
    expect(snap.thesis.state).toBe('unsupported');
    expect(snap.thesis.supported).toBe(false);
    expect(snap.thesis.statement).toBeNull();
  });

  it('one correct connection counts but does not complete a pathway', () => {
    const out = attemptConnection(exhibit1, createProgress(), { source: 'outer-core', destination: 'magnetic-field', verb: 'produces' });
    expect(out.isNewConnection).toBe(true);
    expect(out.pathwayJustCompleted).toBeNull();
    const s = getPathwayStatus(exhibit1, out.progress, 'geophysical');
    expect(s.connectionsMade).toBe(1);
    expect(s.complete).toBe(false);
  });

  it('completing a pathway reports it once and does not complete the others', () => {
    for (const id of ['geophysical', 'atmospheric', 'oceanic'] as const) {
      const done = completePathway(createProgress(), id);
      for (const other of ['geophysical', 'atmospheric', 'oceanic'] as const) {
        const s = getPathwayStatus(exhibit1, done, other);
        expect(s.complete, `${id} done, checking ${other}`).toBe(other === id);
        expect(s.connectionsMade).toBe(other === id ? 3 : 0);
      }
    }
  });

  it('flags pathwayJustCompleted only on the final connection of that pathway', () => {
    let p = createProgress();
    const flags: (PathwayId | null)[] = [];
    for (const r of exhibit1.rules.filter((x) => x.pathwayId === 'atmospheric')) {
      const out = attemptConnection(exhibit1, p, { source: r.source, destination: r.destination, verb: r.verb });
      flags.push(out.pathwayJustCompleted);
      p = out.progress;
    }
    expect(flags).toEqual([null, null, 'atmospheric']);
  });

  it('connections can be made in any order', () => {
    let p = createProgress();
    for (const r of [...exhibit1.rules.filter((x) => x.pathwayId === 'oceanic')].reverse()) {
      p = attemptConnection(exhibit1, p, { source: r.source, destination: r.destination, verb: r.verb }).progress;
    }
    expect(getPathwayStatus(exhibit1, p, 'oceanic').complete).toBe(true);
  });
});

describe('wrong attempts and repeats', () => {
  it('wrong attempts never change progress', () => {
    const start = createProgress();
    const attempts = [
      { source: 'outer-core', destination: 'magnetic-field', verb: 'reactsWith' as const }, // wrong verb
      { source: 'magnetic-field', destination: 'outer-core', verb: 'produces' as const }, // wrong direction
      { source: 'outer-core', destination: 'biological-oxygen', verb: 'produces' as const }, // cross-pathway
      { source: 'outer-core', destination: 'solar-wind', verb: 'produces' as const }, // wrong pair
    ];
    for (const a of attempts) {
      const out = attemptConnection(exhibit1, start, a);
      expect(out.result.isCorrect).toBe(false);
      expect(out.progress).toBe(start);
      expect(out.progress.madeConnections).toEqual([]);
      expect(out.isNewConnection).toBe(false);
    }
  });

  it('repeating a correct connection is not counted twice', () => {
    const a = { source: 'outer-core', destination: 'magnetic-field', verb: 'produces' as const };
    const first = attemptConnection(exhibit1, createProgress(), a);
    const second = attemptConnection(exhibit1, first.progress, a);
    expect(second.isNewConnection).toBe(false);
    expect(second.progress.madeConnections).toEqual(['core-produces-field']);
    expect(second.result.isCorrect).toBe(true);
    expect(second.result.feedback).toMatch(/already made/i);
  });

  it('does not change the old progress object (returns a new one)', () => {
    const start = createProgress();
    attemptConnection(exhibit1, start, { source: 'outer-core', destination: 'magnetic-field', verb: 'produces' });
    expect(start.madeConnections).toEqual([]);
  });

  it('ignores unknown rule ids in progress when counting', () => {
    const odd: LoomProgress = { madeConnections: ['not-a-rule', 'core-produces-field'] };
    expect(getPathwayStatus(exhibit1, odd, 'geophysical').connectionsMade).toBe(1);
  });
});

describe('central thesis convergence (AC6)', () => {
  it('is partial after one or two pathways and never supported before all three', () => {
    const one = completePathway(createProgress(), 'geophysical');
    expect(getThesisStatus(exhibit1, one).state).toBe('partial');
    expect(getThesisStatus(exhibit1, one).supported).toBe(false);
    expect(getThesisStatus(exhibit1, one).statement).toBeNull();

    const two = completePathway(one, 'atmospheric');
    const t2 = getThesisStatus(exhibit1, two);
    expect(t2.state).toBe('partial');
    expect(t2.supported).toBe(false);
    expect(t2.completePathways).toEqual(['geophysical', 'atmospheric']);
    expect(t2.incompletePathways).toEqual(['oceanic']);
  });

  it('is supported only when all three pathways are complete, in any order', () => {
    const orders: PathwayId[][] = [
      ['geophysical', 'atmospheric', 'oceanic'],
      ['oceanic', 'geophysical', 'atmospheric'],
      ['atmospheric', 'oceanic', 'geophysical'],
    ];
    for (const order of orders) {
      let p = createProgress();
      for (const id of order) p = completePathway(p, id);
      const t = getThesisStatus(exhibit1, p);
      expect(t.state).toBe('supported');
      expect(t.supported).toBe(true);
      expect(t.statement).toBe(exhibit1.thesis.supportedStatement);
    }
  });

  it('flags thesisJustSupported exactly once, on the very last connection', () => {
    let p = createProgress();
    const flags: boolean[] = [];
    for (const r of exhibit1.rules) {
      const out = attemptConnection(exhibit1, p, { source: r.source, destination: r.destination, verb: r.verb });
      flags.push(out.thesisJustSupported);
      p = out.progress;
    }
    expect(flags.filter(Boolean)).toHaveLength(1);
    expect(flags[flags.length - 1]).toBe(true);
  });

  it('missing a single connection keeps the thesis unsupported', () => {
    let p = createProgress();
    const skip = exhibit1.rules[exhibit1.rules.length - 1]!.id;
    for (const r of exhibit1.rules.filter((x) => x.id !== skip)) {
      p = attemptConnection(exhibit1, p, { source: r.source, destination: r.destination, verb: r.verb }).progress;
    }
    expect(getThesisStatus(exhibit1, p).supported).toBe(false);
    expect(getThesisStatus(exhibit1, p).completePathways).toHaveLength(2);
  });

  it('always states that the thesis is convergence, not causation', () => {
    expect(getThesisStatus(exhibit1, createProgress()).convergenceNote).toMatch(/convergence of evidence/i);
  });

  it('snapshot lists every pathway with its status for a future renderer', () => {
    const p = completePathway(createProgress(), 'oceanic');
    const snap = getLoomSnapshot(exhibit1, p);
    expect(snap.pathways.map((s) => [s.pathwayId, s.complete])).toEqual([
      ['geophysical', false],
      ['atmospheric', false],
      ['oceanic', true],
    ]);
  });
});
