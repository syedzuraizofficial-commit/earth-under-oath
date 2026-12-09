import { describe, expect, it } from 'vitest';
import { exhibit1 } from '../src/data/exhibit1';
import { FRAGMENT_ORDER, evidenceNote, fragmentById, pathwayOfFragment, sortEvidence } from '../src/game3d/gameplay/evidence';

describe('evidence', () => {
  it('knows all 12 fragments of the reviewed exhibit, in exhibit order', () => {
    expect(FRAGMENT_ORDER).toHaveLength(12);
    expect(FRAGMENT_ORDER).toEqual(exhibit1.fragments.map((f) => f.id));
  });

  it('looks up fragments and throws a clear error for an unknown one', () => {
    expect(fragmentById('outer-core').name).toBe('Liquid outer core');
    expect(pathwayOfFragment('great-oxidation')).toBe('atmospheric');
    expect(() => fragmentById('nope')).toThrow('Unknown evidence fragment: nope');
  });

  it('sorts collected evidence into exhibit order without changing the original list', () => {
    const found = ['atmospheric-erosion', 'outer-core', 'solar-wind'];
    expect(sortEvidence(found)).toEqual(['outer-core', 'solar-wind', 'atmospheric-erosion']);
    expect(found[0]).toBe('atmospheric-erosion');
  });

  it('the note for each fragment uses the reviewed plain-words text and carries its caution', () => {
    for (const f of exhibit1.fragments) {
      const note = evidenceNote(f.id);
      expect(note.heading).toBe(`EVIDENCE COLLECTED: ${f.name}`);
      expect(note.text).toContain(f.studentExplanation);
      if (f.caveat) expect(note.text).toContain(f.caveat);
    }
  });

  it('keeps the science qualifications: the magnetic field is not a perfect shield, and erosion is only reduced', () => {
    expect(evidenceNote('magnetic-field').text).toMatch(/not a perfect shield/i);
    expect(evidenceNote('atmospheric-erosion').text).toMatch(/reduces some/i);
    expect(evidenceNote('outer-core').text).toMatch(/sample the core directly/i);
  });
});
