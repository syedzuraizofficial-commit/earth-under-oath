import { describe, expect, it } from 'vitest';
import { exhibit1 } from '../src/data/exhibit1';
import { GameSession, LOOM_CONTROLS, VAULT_IDS, reachOf, type GameId, type Interaction } from '../src/game3d/gameplay/session';
import { BEAT_FIRST_PATHWAY, DOOR_CORE_VAULT_CAPTION, OBJECTIVE } from '../src/game3d/gameplay/text';
import { STATIONS } from '../src/game3d/gameplay/vault';
import { CAPTIONS } from '../src/game3d/tribunal/text';

const ready = () => {
  const s = new GameSession();
  s.startPlaying();
  return s;
};

/** Do the whole Core Vault, the way a player would. Returns the session standing back in the Tribunal. */
function vaultDone(): GameSession {
  const s = ready();
  s.interact('earth');
  s.interact('door-core-vault');
  for (const st of STATIONS) s.interact(st.id);
  s.interact('vault-exit');
  return s;
}

/** Work the Loom: place two pieces, set the dial, pull the lever. */
function weave(s: GameSession, from: string, to: string, verb: string): Interaction {
  const press = (control: GameId, done: () => boolean) => {
    for (let i = 0; i < 20 && !done(); i++) s.interact(control);
  };
  press('loom-from', () => s.snapshot().loom.fromId === from);
  press('loom-to', () => s.snapshot().loom.toId === to);
  press('loom-dial', () => s.snapshot().loom.verb === verb);
  return s.interact('loom-lever');
}

describe('before the opening ends', () => {
  it('nothing can be done, and there is no objective', () => {
    const s = new GameSession();
    expect(s.interact('earth')).toEqual({ caption: null, ledger: null, effects: [] });
    expect(s.interact('door-core-vault').effects).toEqual([]);
    expect(s.objective()).toBeNull();
    expect(s.inspected()).toEqual([]);
  });
});

describe('the Tribunal before the Core Vault', () => {
  it('starts in the Tribunal and asks the player to look at the Earth, then to enter the Core Vault', () => {
    const s = ready();
    expect(s.zone()).toBe('tribunal');
    expect(s.objective()).toBe(OBJECTIVE.earth);
    const r = s.interact('earth');
    expect(r.caption).toBe(CAPTIONS.earth);
    expect(s.inspected()).toEqual(['earth']);
    expect(s.objective()).toBe(OBJECTIVE.enterVault);
  });

  it('the Loom table, the Arbiter and the sealed doors can still be inspected, with no effect on the zone', () => {
    const s = ready();
    for (const id of ['loom', 'arbiter', 'door-first-breath', 'door-oceans-secret'] as const) {
      const r = s.interact(id);
      expect(r.caption).toBe(CAPTIONS[id]);
      expect(r.effects).toEqual([]);
    }
    expect(s.zone()).toBe('tribunal');
  });

  it('Door I leads into the Core Vault, and the door says so', () => {
    const s = ready();
    const r = s.interact('door-core-vault');
    expect(r.caption).toBe(DOOR_CORE_VAULT_CAPTION);
    expect(r.effects).toEqual([{ kind: 'zone', to: 'vault' }]);
    expect(s.zone()).toBe('vault');
    expect(s.inspected()).toEqual(['door-core-vault']);
  });
});

describe('the Core Vault investigation', () => {
  it('the objective follows the stations in order', () => {
    const s = ready();
    s.interact('door-core-vault');
    const seen: (string | null)[] = [];
    for (const st of STATIONS) {
      seen.push(s.objective());
      s.interact(st.id);
    }
    expect(seen).toEqual([OBJECTIVE.stations['vault-core'], OBJECTIVE.stations['vault-dynamo'], OBJECTIVE.stations['vault-aperture'], OBJECTIVE.stations['vault-air']]);
    expect(s.objective()).toBe(OBJECTIVE.leaveVault);
  });

  it('each station gives its evidence with a plain-words note and a caution, and adds it to the satchel', () => {
    const s = ready();
    s.interact('door-core-vault');
    const r = s.interact('vault-core');
    expect(r.effects).toEqual([{ kind: 'collect', fragmentId: 'outer-core' }]);
    expect(r.ledger?.heading).toBe('EVIDENCE COLLECTED: Liquid outer core');
    expect(r.ledger?.text).toContain('hot liquid metal');
    expect(r.ledger?.tone).toBe('success');
    expect(s.evidence()).toEqual(['outer-core']);
  });

  it('a station used too early only gives a hint, and no evidence', () => {
    const s = ready();
    s.interact('door-core-vault');
    const r = s.interact('vault-aperture');
    expect(r.ledger).toBeNull();
    expect(r.caption).toMatch(/no field yet/i);
    expect(r.effects).toEqual([]);
    expect(s.evidence()).toEqual([]);
  });

  it('the exit stays closed until all four stations are done', () => {
    const s = ready();
    s.interact('door-core-vault');
    s.interact('vault-core');
    expect(s.prompt('vault-exit')).toMatch(/still has more to show/);
    const r = s.interact('vault-exit');
    expect(r.effects).toEqual([]);
    expect(s.zone()).toBe('vault');
  });

  it('after all four, the exit returns the player to the Tribunal, holding all four pieces of evidence', () => {
    const s = vaultDone();
    expect(s.zone()).toBe('tribunal');
    expect(s.evidence()).toEqual(['outer-core', 'magnetic-field', 'solar-wind', 'atmospheric-erosion']);
    expect(s.objective()).toBe(OBJECTIVE.weave);
  });

  it('the last station becomes a field switch, with an honest note, once everything is collected', () => {
    const s = ready();
    s.interact('door-core-vault');
    for (const st of STATIONS) s.interact(st.id);
    expect(s.prompt('vault-air')).toMatch(/Switch the field off/);
    const off = s.interact('vault-air');
    expect(off.caption).toMatch(/simplified model/);
    expect(off.caption).toMatch(/not a perfect shield/);
    expect(s.snapshot().vault.fieldOn).toBe(false);
    expect(s.prompt('vault-air')).toMatch(/back on/);
    s.interact('vault-air');
    expect(s.snapshot().vault.fieldOn).toBe(true);
    expect(s.evidence()).toHaveLength(4); // switching never gives a second copy
  });

  it('the prompts follow the state of each station', () => {
    const s = ready();
    s.interact('door-core-vault');
    expect(s.prompt('vault-core')).toBe(STATIONS[0]!.prompt);
    s.interact('vault-core');
    expect(s.prompt('vault-core')).toBe('The Core: done');
  });
});

describe('the Loom machine', () => {
  it('cannot be loaded before any evidence is collected', () => {
    const s = ready();
    const r = s.interact('loom-from');
    expect(r.caption).toMatch(/Collect evidence/);
    expect(s.snapshot().loom.fromId).toBeNull();
  });

  it('the dial and the lever work, and an unfinished setting is explained', () => {
    const s = vaultDone();
    expect(s.interact('loom-dial').caption).toBe('Relationship: Produces');
    const r = s.interact('loom-lever');
    expect(r.ledger?.heading).toBe('Not ready yet');
    expect(r.effects).toEqual([]);
  });

  it('a correct connection is accepted by the existing validation, with the reason it is valid', () => {
    const s = vaultDone();
    const r = weave(s, 'outer-core', 'magnetic-field', 'produces');
    expect(r.ledger?.heading).toBe('Connection confirmed');
    expect(r.ledger?.text).toMatch(/geodynamo/);
    expect(r.effects).toEqual([{ kind: 'loom-accept', ruleId: 'core-produces-field' }]);
    expect(s.snapshot().loom.made).toEqual(['core-produces-field']);
    expect(s.snapshot().loom).toMatchObject({ fromId: null, toId: null, verb: null });
    expect(s.stats()).toEqual({ correct: 1, wrong: 0 });
  });

  it('a wrong relationship word gets the educational hint, counts as a mistake, and keeps the setting so it can be corrected', () => {
    const s = vaultDone();
    const rule = exhibit1.rules.find((x) => x.id === 'core-produces-field')!;
    const r = weave(s, 'outer-core', 'magnetic-field', 'reactsWith');
    expect(r.ledger?.tone).toBe('error');
    expect(r.ledger?.text).toBe(rule.wrongVerbFeedback);
    expect(r.effects).toEqual([{ kind: 'loom-reject', outcome: 'wrong-verb' }]);
    expect(s.snapshot().loom.fromId).toBe('outer-core');
    expect(s.stats()).toEqual({ correct: 0, wrong: 1 });
    // fix the dial and try again
    const again = weave(s, 'outer-core', 'magnetic-field', 'produces');
    expect(again.ledger?.heading).toBe('Connection confirmed');
    expect(s.stats()).toEqual({ correct: 1, wrong: 1 });
  });

  it('a link that is not there is rejected with its own explanation', () => {
    const s = vaultDone();
    const r = weave(s, 'outer-core', 'atmospheric-erosion', 'helpsReduce');
    expect(r.effects).toEqual([{ kind: 'loom-reject', outcome: 'wrong-pair' }]);
    expect(r.ledger?.text).toMatch(/through the magnetic field/);
  });

  it('weaving all three connections completes the pathway: the Arbiter reacts, and the objective moves on', () => {
    const s = vaultDone();
    const results = exhibit1.rules.filter((x) => x.pathwayId === 'geophysical').map((x) => weave(s, x.source, x.destination, x.verb));
    expect(results.map((r) => r.effects.map((e) => e.kind))).toEqual([['loom-accept'], ['loom-accept'], ['loom-accept', 'beat']]);
    expect(results[2]!.effects[1]).toEqual({ kind: 'beat', lines: BEAT_FIRST_PATHWAY });
    expect(results[2]!.ledger?.extraLines[0]).toContain('Pathway complete: Geophysical Defense');
    expect(s.pathwaysComplete()).toEqual(['geophysical']);
    expect(s.objective()).toBe(OBJECTIVE.firstDone);
    expect(s.stats()).toEqual({ correct: 3, wrong: 0 });
  });

  it('repeating a finished connection is not counted twice and does not repeat the Arbiter', () => {
    const s = vaultDone();
    for (const x of exhibit1.rules.filter((r) => r.pathwayId === 'geophysical')) weave(s, x.source, x.destination, x.verb);
    const again = weave(s, 'outer-core', 'magnetic-field', 'produces');
    expect(again.ledger?.heading).toBe('Already connected');
    expect(again.effects).toEqual([]);
    expect(s.stats().correct).toBe(3);
    expect(s.pathwaysComplete()).toEqual(['geophysical']);
  });
});

describe('prompts, reach and the picture of the game', () => {
  it('every control and station has a prompt, and the Loom controls and vault pieces can be reached from a sensible distance', () => {
    const s = ready();
    for (const id of [...LOOM_CONTROLS, ...VAULT_IDS]) {
      expect(s.prompt(id).length).toBeGreaterThan(5);
      expect(reachOf(id)).toBeGreaterThan(1.5);
      expect(reachOf(id)).toBeLessThan(5);
    }
    expect(reachOf('earth')).toBe(6.5);
    expect(reachOf('arbiter')).toBe(40);
  });

  it('the snapshot tells the scene everything it needs to draw', () => {
    const s = vaultDone();
    const snap = s.snapshot();
    expect(snap.zone).toBe('tribunal');
    expect(snap.vault.portalOpen).toBe(true);
    expect(snap.loom.collected).toHaveLength(4);
    expect(snap.pathwaysComplete).toEqual([]);
  });
});
