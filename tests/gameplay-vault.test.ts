import { describe, expect, it } from 'vitest';
import { exhibit1 } from '../src/data/exhibit1';
import {
  FIELD_OFF_NOTE,
  STATIONS,
  canUse,
  createVaultState,
  isStationId,
  nextStation,
  stationDef,
  useStation,
  vaultComplete,
  vaultLook,
  type StationId,
} from '../src/game3d/gameplay/vault';

const inOrder = (): StationId[] => STATIONS.map((s) => s.id);

function doAll() {
  let state = createVaultState();
  for (const id of inOrder()) state = useStation(state, id).state;
  return state;
}

describe('the Core Vault stations', () => {
  it('give exactly the four fragments of the geophysical pathway, in cause-and-effect order', () => {
    expect(STATIONS.map((s) => s.fragmentId)).toEqual(['outer-core', 'magnetic-field', 'solar-wind', 'atmospheric-erosion']);
    const pathway = exhibit1.fragments.filter((f) => f.pathwayId === 'geophysical').map((f) => f.id).sort();
    expect([...STATIONS.map((s) => s.fragmentId)].sort()).toEqual(pathway);
    expect(STATIONS.map((s) => s.order)).toEqual([1, 2, 3, 4]);
  });

  it('can only be used in order: each needs the one before it', () => {
    const s = createVaultState();
    expect(canUse(s, 'vault-core')).toBe(true);
    for (const id of inOrder().slice(1)) expect(canUse(s, id)).toBe(false);
    const r = useStation(s, 'vault-dynamo');
    expect(r.outcome).toBe('blocked');
    expect(r.fragmentId).toBeNull();
    expect(r.state).toBe(s);
    expect(r.caption).toBe(stationDef('vault-dynamo').blocked);
  });

  it('a blocked station gives a hint about the cause, and never the answer', () => {
    for (const s of STATIONS.slice(1)) {
      expect(s.blocked.length).toBeGreaterThan(10);
      expect(s.blocked.toLowerCase()).not.toContain(s.fragmentId.replace(/-/g, ' '));
    }
  });

  it('each station gives its evidence once, in order, and the vault is complete after the fourth', () => {
    let state = createVaultState();
    const got: (string | null)[] = [];
    for (const id of inOrder()) {
      const r = useStation(state, id);
      expect(r.outcome).toBe('done');
      got.push(r.fragmentId);
      state = r.state;
    }
    expect(got).toEqual(['outer-core', 'magnetic-field', 'solar-wind', 'atmospheric-erosion']);
    expect(vaultComplete(state)).toBe(true);
    expect(nextStation(state)).toBeNull();
  });

  it('using a finished station again gives no second copy of the evidence', () => {
    const state = useStation(createVaultState(), 'vault-core').state;
    const again = useStation(state, 'vault-core');
    expect(again.outcome).toBe('already-done');
    expect(again.fragmentId).toBeNull();
    expect(again.state).toBe(state);
  });

  it('after all four, the last station switches the field off and on so the two can be compared, with an honest note', () => {
    const all = doAll();
    const off = useStation(all, 'vault-air');
    expect(off.outcome).toBe('field-off');
    expect(off.state.fieldOn).toBe(false);
    expect(off.caption).toBe(FIELD_OFF_NOTE);
    expect(off.caption).toMatch(/simplified model/);
    expect(off.caption).toMatch(/not a perfect shield/);
    expect(off.fragmentId).toBeNull();
    const on = useStation(off.state, 'vault-air');
    expect(on.outcome).toBe('field-on');
    expect(on.state.fieldOn).toBe(true);
  });

  it('the field switch does nothing before the fourth station is done', () => {
    const three = useStation(useStation(useStation(createVaultState(), 'vault-core').state, 'vault-dynamo').state, 'vault-aperture').state;
    expect(useStation(three, 'vault-air').outcome).toBe('done'); // that is the real fourth use, not a switch
  });

  it('tells the scene what to show: convection, field, wind, erosion and the gate, as the stations are used', () => {
    let s = createVaultState();
    expect(vaultLook(s)).toMatchObject({ convection: false, fieldVisible: false, windOn: false, erosionVisible: false, portalOpen: false });
    s = useStation(s, 'vault-core').state;
    expect(vaultLook(s)).toMatchObject({ convection: true, fieldVisible: false });
    s = useStation(s, 'vault-dynamo').state;
    expect(vaultLook(s)).toMatchObject({ fieldVisible: true, windOn: false });
    s = useStation(s, 'vault-aperture').state;
    expect(vaultLook(s)).toMatchObject({ windOn: true, erosionVisible: false, portalOpen: false });
    s = useStation(s, 'vault-air').state;
    expect(vaultLook(s)).toMatchObject({ erosionVisible: true, portalOpen: true });
    s = useStation(s, 'vault-air').state; // field off
    expect(vaultLook(s)).toMatchObject({ fieldVisible: false, fieldOn: false, portalOpen: true });
  });

  it('knows its own station ids', () => {
    expect(isStationId('vault-core')).toBe(true);
    expect(isStationId('loom-lever')).toBe(false);
    expect(() => stationDef('nope' as StationId)).toThrow('Unknown station');
  });
});
