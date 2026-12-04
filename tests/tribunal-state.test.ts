import { describe, expect, it } from 'vitest';
import { DOORS } from '../src/game3d/tribunal/layout';
import {
  INSPECTABLES,
  createTribunalState,
  doorInspectedCount,
  doorIsAvailable,
  finishOpening,
  inspect,
  inspectableDef,
  objectiveFor,
  type InspectableId,
} from '../src/game3d/tribunal/state';
import { CAPTIONS, OBJECTIVES, PROMPTS } from '../src/game3d/tribunal/text';

describe('what can be inspected', () => {
  it('covers the Earth, the Loom, the Arbiter and all three doors, each with a prompt and a caption', () => {
    const ids = INSPECTABLES.map((i) => i.id).sort();
    expect(ids).toEqual(['arbiter', 'door-core-vault', 'door-first-breath', 'door-oceans-secret', 'earth', 'loom']);
    for (const def of INSPECTABLES) {
      expect(def.prompt.length).toBeGreaterThan(5);
      expect(def.caption.length).toBeGreaterThan(20);
      expect(def.reach).toBeGreaterThan(0);
    }
    expect(Object.keys(PROMPTS).sort()).toEqual(ids);
    expect(Object.keys(CAPTIONS).sort()).toEqual(ids);
  });

  it('identifies the Core Vault as the first, available memory and the other two as sealed', () => {
    expect(doorIsAvailable('core-vault')).toBe(true);
    expect(doorIsAvailable('first-breath')).toBe(false);
    expect(doorIsAvailable('oceans-secret')).toBe(false);
    expect(CAPTIONS['door-core-vault']).toMatch(/^I · THE CORE VAULT/);
    expect(CAPTIONS['door-first-breath']).toMatch(/Sealed/);
    expect(CAPTIONS['door-oceans-secret']).toMatch(/Sealed/);
    expect(inspectableDef('door-core-vault').prompt).toMatch(/Door I/);
  });

  it('keeps short captions: a sentence or two, not an information panel', () => {
    for (const def of INSPECTABLES) expect(def.caption.length).toBeLessThan(170);
  });

  it('throws a clear error for an unknown id', () => {
    expect(() => inspectableDef('nope' as InspectableId)).toThrow('Unknown inspectable');
  });
});

describe('inspecting and objectives', () => {
  it('gives no objective until the opening is over', () => {
    expect(objectiveFor(createTribunalState())).toBeNull();
  });

  it('first asks the player to inspect the Earth, then the three doors, then to go to the Core Vault', () => {
    let s = finishOpening(createTribunalState());
    expect(objectiveFor(s)).toBe(OBJECTIVES.earth);

    s = inspect(s, 'earth').state;
    expect(objectiveFor(s)).toBe(OBJECTIVES.doors(0));

    s = inspect(s, 'door-first-breath').state;
    s = inspect(s, 'door-oceans-secret').state;
    expect(objectiveFor(s)).toBe(OBJECTIVES.doors(2));
    expect(doorInspectedCount(s)).toBe(2);

    s = inspect(s, 'door-core-vault').state;
    expect(objectiveFor(s)).toBe(OBJECTIVES.coreVault);
    expect(objectiveFor(s)).toMatch(/Core Vault/);
  });

  it('inspecting the Loom or the Arbiter never changes the objective', () => {
    let s = finishOpening(createTribunalState());
    const before = objectiveFor(s);
    s = inspect(s, 'loom').state;
    s = inspect(s, 'arbiter').state;
    expect(objectiveFor(s)).toBe(before);
  });

  it('reports whether it is the first time, and counts each thing only once', () => {
    const s0 = finishOpening(createTribunalState());
    const first = inspect(s0, 'earth');
    expect(first.firstTime).toBe(true);
    expect(first.caption).toBe(CAPTIONS.earth);
    const again = inspect(first.state, 'earth');
    expect(again.firstTime).toBe(false);
    expect(again.state.inspected).toEqual(['earth']);
    expect(again.state).toBe(first.state);
  });

  it('does not change the old state object', () => {
    const s0 = finishOpening(createTribunalState());
    inspect(s0, 'earth');
    expect(s0.inspected).toEqual([]);
  });

  it('every door definition has a matching inspectable', () => {
    for (const door of DOORS) expect(() => inspectableDef(`door-${door.id}`)).not.toThrow();
  });

  it('the Earth must be approached (reach under 10 m), while the Arbiter can be seen from anywhere', () => {
    expect(inspectableDef('earth').reach).toBeLessThan(10);
    expect(inspectableDef('arbiter').reach).toBeGreaterThan(25);
  });
});
