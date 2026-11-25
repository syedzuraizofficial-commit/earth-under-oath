import { describe, expect, it } from 'vitest';
import { exhibit1 } from '../src/data/exhibit1';
import { checkConnection } from '../src/loom/validate';
import type { VerbId } from '../src/loom/types';

const allVerbs = exhibit1.verbs.map((v) => v.id);
const fragmentById = (id: string) => exhibit1.fragments.find((f) => f.id === id)!;

describe('correct connections (AC3)', () => {
  it('accepts every rule with the right source, destination and verb', () => {
    for (const r of exhibit1.rules) {
      const res = checkConnection(exhibit1, { source: r.source, destination: r.destination, verb: r.verb });
      expect(res.outcome, r.id).toBe('correct');
      expect(res.isCorrect).toBe(true);
      expect(res.ruleId).toBe(r.id);
      expect(res.pathwayId).toBe(r.pathwayId);
      expect(res.feedback).toContain(r.statement);
      expect(res.feedback).toContain(r.explanation);
    }
  });

  it('example: core produces magnetic field', () => {
    const res = checkConnection(exhibit1, { source: 'outer-core', destination: 'magnetic-field', verb: 'produces' });
    expect(res.isCorrect).toBe(true);
    expect(res.feedback).toMatch(/geodynamo/);
  });

  it('keeps the “not a perfect defense” qualification in the erosion explanation', () => {
    const res = checkConnection(exhibit1, { source: 'magnetic-field', destination: 'atmospheric-erosion', verb: 'helpsReduce' });
    expect(res.feedback).toMatch(/not a perfect defense/i);
  });

  it('keeps the sinks qualification in the oxygen explanation', () => {
    const res = checkConnection(exhibit1, { source: 'biological-oxygen', destination: 'great-oxidation', verb: 'accumulatesDuring' });
    expect(res.feedback).toMatch(/does not say photosynthesis alone caused/i);
  });
});

describe('incorrect verbs (AC3, AC4)', () => {
  it('rejects every wrong verb for every rule, with that rule’s own feedback', () => {
    for (const r of exhibit1.rules) {
      for (const verb of allVerbs.filter((v) => v !== r.verb)) {
        const res = checkConnection(exhibit1, { source: r.source, destination: r.destination, verb });
        expect(res.outcome, `${r.id} + ${verb}`).toBe('wrong-verb');
        expect(res.isCorrect).toBe(false);
        expect(res.ruleId).toBe(r.id);
        expect(res.feedback).toBe(r.wrongVerbFeedback);
      }
    }
  });

  it('wrong-verb feedback does not simply hand over the answer word', () => {
    for (const r of exhibit1.rules) {
      const label = exhibit1.verbs.find((v) => v.id === r.verb)!.label.toLowerCase();
      expect(r.wrongVerbFeedback.toLowerCase()).not.toContain(label);
    }
  });

  it('example: core “reacts with” magnetic field is rejected', () => {
    const res = checkConnection(exhibit1, { source: 'outer-core', destination: 'magnetic-field', verb: 'reactsWith' });
    expect(res.outcome).toBe('wrong-verb');
  });

  it('rejects an unknown verb', () => {
    const res = checkConnection(exhibit1, { source: 'outer-core', destination: 'magnetic-field', verb: 'teleports' as VerbId });
    expect(res.outcome).toBe('unknown-verb');
  });
});

describe('direction', () => {
  it('rejects one-way rules written backwards, with specific feedback', () => {
    const res = checkConnection(exhibit1, { source: 'magnetic-field', destination: 'outer-core', verb: 'produces' });
    expect(res.outcome).toBe('wrong-direction');
    expect(res.feedback).toContain('Liquid outer core');
  });

  it('accepts either direction for “interacts with” and “reacts with”', () => {
    expect(checkConnection(exhibit1, { source: 'solar-wind', destination: 'magnetic-field', verb: 'interactsWith' }).isCorrect).toBe(true);
    expect(checkConnection(exhibit1, { source: 'oxygen-sinks', destination: 'biological-oxygen', verb: 'reactsWith' }).isCorrect).toBe(true);
  });

  it('still checks the verb when the pair is given in the reversed (allowed) order', () => {
    const res = checkConnection(exhibit1, { source: 'solar-wind', destination: 'magnetic-field', verb: 'produces' });
    expect(res.outcome).toBe('wrong-verb');
  });
});

describe('incorrect nodes (AC4)', () => {
  it('gives specific feedback for each known tempting mistake, whatever the verb', () => {
    for (const m of exhibit1.misconnections) {
      for (const verb of allVerbs) {
        const forward = checkConnection(exhibit1, { source: m.fragmentA, destination: m.fragmentB, verb });
        const backward = checkConnection(exhibit1, { source: m.fragmentB, destination: m.fragmentA, verb });
        expect(forward.outcome).toBe('wrong-pair');
        expect(forward.feedback).toBe(m.feedback);
        expect(backward.feedback).toBe(m.feedback);
      }
    }
  });

  it('example: core → erosion explains that the effect travels through the field', () => {
    const res = checkConnection(exhibit1, { source: 'outer-core', destination: 'atmospheric-erosion', verb: 'helpsReduce' });
    expect(res.isCorrect).toBe(false);
    expect(res.feedback).toMatch(/through the magnetic field/);
  });

  it('example: photosynthesis → Great Oxidation Event notes the timing is debated', () => {
    const res = checkConnection(exhibit1, { source: 'oxygenic-photosynthesis', destination: 'great-oxidation', verb: 'produces' });
    expect(res.feedback).toMatch(/debated/);
  });

  it('every wrong pair in the same pathway fails and names its pathway or the fragments', () => {
    for (const a of exhibit1.fragments) {
      for (const b of exhibit1.fragments) {
        if (a.id === b.id || a.pathwayId !== b.pathwayId) continue;
        for (const verb of allVerbs) {
          const res = checkConnection(exhibit1, { source: a.id, destination: b.id, verb });
          const isRulePair = exhibit1.rules.some(
            (r) => (r.source === a.id && r.destination === b.id) || (r.eitherDirection === true && r.source === b.id && r.destination === a.id),
          );
          if (!isRulePair) {
            expect(res.isCorrect, `${a.id}->${b.id} ${verb}`).toBe(false);
            expect(res.feedback.length).toBeGreaterThan(20);
          }
        }
      }
    }
  });

  it('reversed rule pairs get direction feedback', () => {
    const res = checkConnection(exhibit1, { source: 'organic-carbon', destination: 'phytoplankton-photosynthesis', verb: 'exportsTo' });
    expect(res.outcome).toBe('wrong-direction');
  });

  it('generic fallback feedback (used if a pair has no hand-written feedback) names the pathway and fragment', () => {
    // Every pair in Exhibit I has its own feedback, so test the fallback on a copy with one entry removed.
    const copy = structuredClone(exhibit1);
    copy.misconnections = copy.misconnections.filter((m) => !(m.fragmentA === 'phytoplankton-photosynthesis' && m.fragmentB === 'marine-food-web'));
    const res = checkConnection(copy, { source: 'marine-food-web', destination: 'phytoplankton-photosynthesis', verb: 'movesThrough' });
    expect(res.outcome).toBe('wrong-pair');
    expect(res.feedback).toContain('Oceanic Carbon Transport');
    expect(res.feedback).toContain('Marine food webs');
    expect(res.feedback).toContain(fragmentById('marine-food-web').studentExplanation);
  });

  it('rejects connecting a fragment to itself', () => {
    const res = checkConnection(exhibit1, { source: 'outer-core', destination: 'outer-core', verb: 'produces' });
    expect(res.outcome).toBe('same-fragment');
  });

  it('rejects unknown fragments', () => {
    expect(checkConnection(exhibit1, { source: 'nope', destination: 'outer-core', verb: 'produces' }).outcome).toBe('unknown-fragment');
    expect(checkConnection(exhibit1, { source: 'outer-core', destination: 'nope', verb: 'produces' }).outcome).toBe('unknown-fragment');
  });
});

describe('no connections between pathways (AC7)', () => {
  it('rejects every cross-pathway pair with every verb, in both directions', () => {
    for (const a of exhibit1.fragments) {
      for (const b of exhibit1.fragments) {
        if (a.pathwayId === b.pathwayId) continue;
        for (const verb of allVerbs) {
          const res = checkConnection(exhibit1, { source: a.id, destination: b.id, verb });
          expect(res.outcome, `${a.id}->${b.id} ${verb}`).toBe('cross-pathway');
          expect(res.isCorrect).toBe(false);
          expect(res.ruleId).toBeNull();
        }
      }
    }
  });

  it('cross-pathway feedback names both fragments and says the pathways are separate', () => {
    const res = checkConnection(exhibit1, { source: 'magnetic-field', destination: 'biological-oxygen', verb: 'produces' });
    expect(res.feedback).toContain(fragmentById('magnetic-field').name);
    expect(res.feedback).toContain('Biologically produced oxygen');
    expect(res.feedback).toContain('Geophysical Defense');
    expect(res.feedback).toContain('Atmospheric Transformation');
    expect(res.feedback).toMatch(/separate lines of evidence/);
  });

  it('example: Great Oxidation Event → deep-ocean storage is rejected (no claim it created the carbon pump)', () => {
    const res = checkConnection(exhibit1, { source: 'great-oxidation', destination: 'deep-ocean-storage', verb: 'produces' });
    expect(res.outcome).toBe('cross-pathway');
  });
});
