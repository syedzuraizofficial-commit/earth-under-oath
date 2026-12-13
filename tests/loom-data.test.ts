import { describe, expect, it } from 'vitest';
import { exhibit1 } from '../src/data/exhibit1';
import { findDataProblems } from '../src/loom/validate';
import type { ExhibitDefinition, PathwayId } from '../src/loom/types';

const clone = (): ExhibitDefinition => structuredClone(exhibit1);
const fragmentsIn = (id: PathwayId) => exhibit1.fragments.filter((f) => f.pathwayId === id);
const rulesIn = (id: PathwayId) => exhibit1.rules.filter((r) => r.pathwayId === id);
const byId = (id: string) => exhibit1.fragments.find((f) => f.id === id)!;

describe('Exhibit I data (AC1, AC2, AC8)', () => {
  it('has no data problems', () => {
    expect(findDataProblems(exhibit1)).toEqual([]);
  });

  it('has exactly three independent pathways', () => {
    expect(exhibit1.pathways.map((p) => p.id)).toEqual(['geophysical', 'atmospheric', 'oceanic']);
  });

  it('each pathway has 4 fragments and 3 connection rules', () => {
    for (const p of exhibit1.pathways) {
      expect(fragmentsIn(p.id)).toHaveLength(4);
      expect(rulesIn(p.id)).toHaveLength(3);
    }
  });

  it('Path A contains the approved fragments', () => {
    expect(fragmentsIn('geophysical').map((f) => f.id)).toEqual(['outer-core', 'magnetic-field', 'solar-wind', 'atmospheric-erosion']);
  });

  it('Path B contains the approved fragments', () => {
    expect(fragmentsIn('atmospheric').map((f) => f.id)).toEqual(['oxygenic-photosynthesis', 'biological-oxygen', 'oxygen-sinks', 'great-oxidation']);
  });

  it('Path C contains the approved fragments', () => {
    expect(fragmentsIn('oceanic').map((f) => f.id)).toEqual(['phytoplankton-photosynthesis', 'organic-carbon', 'marine-food-web', 'deep-ocean-storage']);
  });

  it('every fragment has a source that exists and all required text', () => {
    const sourceIds = exhibit1.sources.map((s) => s.id);
    for (const f of exhibit1.fragments) {
      expect(sourceIds).toContain(f.sourceId);
      expect(f.shortDescription.length).toBeGreaterThan(0);
      expect(f.scientificExplanation.length).toBeGreaterThan(0);
      expect(f.studentExplanation.length).toBeGreaterThan(0);
    }
  });

  it('uses only the three approved sources, with the archived-page note', () => {
    expect(exhibit1.sources.map((s) => s.id).sort()).toEqual(['nasa-astrobiology', 'nasa-magnetosphere', 'whoi-carbon-pump']);
    expect(exhibit1.sources.find((s) => s.id === 'nasa-astrobiology')?.note).toMatch(/archived/i);
  });

  it('keeps the required scientific caveats with the relevant evidence', () => {
    expect(byId('magnetic-field').caveat).toMatch(/not a perfect shield/i);
    expect(byId('atmospheric-erosion').caveat).toMatch(/reduces some/i);
    expect(byId('oxygenic-photosynthesis').caveat).toMatch(/debated/i);
    expect(byId('oxygen-sinks').caveat).toMatch(/debate/i);
    expect(byId('biological-oxygen').caveat).toMatch(/used up by chemical reactions/i);
    expect(byId('great-oxidation').caveat).toMatch(/present before this event/i);
    expect(byId('great-oxidation').caveat).toMatch(/precise evolutionary origin remains debated/i);
    expect(byId('great-oxidation').caveat).toMatch(/still being studied/i);
    expect(byId('organic-carbon').caveat).toMatch(/recycled/i);
    expect(byId('deep-ocean-storage').caveat).toMatch(/only a fraction/i);
  });

  it('does not present a single settled date for the start of oxygenic photosynthesis', () => {
    const text = byId('oxygenic-photosynthesis').scientificExplanation + byId('oxygenic-photosynthesis').studentExplanation;
    expect(text).not.toMatch(/\d\.\d billion|billion years ago/i);
    expect(byId('oxygenic-photosynthesis').caveat).toMatch(/span more than a billion years/i);
  });

  it('keeps the oxygenic-photosynthesis timing consistent and qualified everywhere', () => {
    const photosynthesis = byId('oxygenic-photosynthesis');
    expect(photosynthesis.scientificExplanation).toMatch(/remains debated/i);
    expect(photosynthesis.scientificExplanation).toMatch(/close to the Great Oxidation Event/i);

    const mistake = exhibit1.misconnections.find(
      (m) => [m.fragmentA, m.fragmentB].sort().join('/') === 'great-oxidation/oxygenic-photosynthesis',
    )!;
    expect(mistake.feedback).toMatch(/present before the Great Oxidation Event/i);
    expect(mistake.feedback).toMatch(/exact evolutionary origin remains debated/i);

    // No text may say flatly that it began / evolved / emerged before the event.
    const everything = JSON.stringify(exhibit1);
    expect(everything).not.toMatch(/(began|evolved|emerged|started) before (the Great Oxidation Event|this event)/i);
  });

  it('never claims the Great Oxidation Event created the carbon pump (it may only deny it)', () => {
    const sentences = JSON.stringify(exhibit1).toLowerCase().split(/[.!?]/);
    const claimPattern = /great oxidation event (created|caused|led to|produced|gave rise to) the (modern )?(biological )?carbon pump/;
    const mentions = sentences.filter((t) => claimPattern.test(t));
    expect(mentions.length).toBeGreaterThan(0); // the denial really is stored with the data
    for (const t of mentions) expect(t).toMatch(/does not claim/);
    expect(exhibit1.pathways.find((p) => p.id === 'oceanic')?.independenceNote).toMatch(/does not claim/i);
  });

  it('uses a small verb vocabulary and every rule verb is in it', () => {
    expect(exhibit1.verbs.length).toBeLessThanOrEqual(10);
    const ids = exhibit1.verbs.map((v) => v.id);
    for (const r of exhibit1.rules) expect(ids).toContain(r.verb);
  });

  it('does not use the same verb to link different relationships inside one pathway where the science differs', () => {
    // Path A uses three different verbs; Path C uses three different verbs.
    for (const id of ['geophysical', 'oceanic'] as const) {
      const verbs = rulesIn(id).map((r) => r.verb);
      expect(new Set(verbs).size).toBe(verbs.length);
    }
  });

  it('every rule has its own explanation and wrong-verb feedback', () => {
    const explanations = exhibit1.rules.map((r) => r.explanation);
    const feedback = exhibit1.rules.map((r) => r.wrongVerbFeedback);
    expect(new Set(explanations).size).toBe(explanations.length);
    expect(new Set(feedback).size).toBe(feedback.length);
  });
});

describe('feedback coverage', () => {
  it('every pair of fragments in a pathway is either a rule or has its own hand-written feedback', () => {
    for (const p of exhibit1.pathways) {
      const ids = exhibit1.fragments.filter((f) => f.pathwayId === p.id).map((f) => f.id);
      for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
          const a = ids[i]!;
          const b = ids[j]!;
          const isRule = exhibit1.rules.some((r) => (r.source === a && r.destination === b) || (r.source === b && r.destination === a));
          const hasFeedback = exhibit1.misconnections.some((m) => (m.fragmentA === a && m.fragmentB === b) || (m.fragmentA === b && m.fragmentB === a));
          expect(isRule || hasFeedback, `${a} / ${b}`).toBe(true);
        }
      }
    }
  });
});

describe('No artificial links between pathways (AC7)', () => {
  it('every rule joins two fragments from the same pathway', () => {
    for (const r of exhibit1.rules) {
      expect(byId(r.source).pathwayId).toBe(r.pathwayId);
      expect(byId(r.destination).pathwayId).toBe(r.pathwayId);
    }
  });

  it('no misconnection entry crosses pathways', () => {
    for (const m of exhibit1.misconnections) {
      expect(byId(m.fragmentA).pathwayId).toBe(byId(m.fragmentB).pathwayId);
    }
  });
});

describe('findDataProblems catches mistakes', () => {
  it('detects a rule that links two pathways', () => {
    const bad = clone();
    bad.rules[0]!.destination = 'oxygen-sinks';
    expect(findDataProblems(bad).join(' ')).toMatch(/different pathways/);
  });

  it('detects an unknown fragment, unknown source, duplicate id and empty text', () => {
    const bad = clone();
    bad.rules[1]!.source = 'nope';
    bad.fragments[0]!.sourceId = 'nope';
    bad.fragments[1]!.id = bad.fragments[0]!.id;
    bad.fragments[2]!.name = '  ';
    const text = findDataProblems(bad).join(' | ');
    expect(text).toMatch(/unknown source fragment nope/);
    expect(text).toMatch(/unknown source nope/);
    expect(text).toMatch(/Duplicate fragment id/);
    expect(text).toMatch(/empty name/);
  });

  it('detects a misconnection that is really a valid rule', () => {
    const bad = clone();
    bad.misconnections.push({ fragmentA: 'outer-core', fragmentB: 'magnetic-field', feedback: 'x' });
    expect(findDataProblems(bad).join(' ')).toMatch(/actually a valid rule/);
  });
});
