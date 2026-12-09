// THE CORE VAULT: the first memory. Four stations, used in order, each one showing a step of the science and giving one piece
// of evidence. The order is the cause-and-effect chain itself, so the player has to understand it to move on:
//   1. stir the outer core         -> the metal moves
//   2. let the currents flow       -> moving metal makes the magnetic field
//   3. open the aperture           -> the solar wind meets the field
//   4. measure the edge of the air -> the field turns most, not all, of the wind aside
// After the fourth, the player may switch the field off and on to compare (a simplified model, clearly labelled).
// Pure logic: no Babylon. The 3D scene just draws whatever this says.

import { fragmentById } from './evidence';

export type StationId = 'vault-core' | 'vault-dynamo' | 'vault-aperture' | 'vault-air';

export interface StationDef {
  id: StationId;
  order: 1 | 2 | 3 | 4;
  name: string;
  prompt: string;
  /** Shown if the player tries this station too early. It is a hint about the cause, never the answer. */
  blocked: string;
  /** What happens in the memory when this station is used. */
  action: string;
  fragmentId: string;
}

export const STATIONS: readonly StationDef[] = [
  {
    id: 'vault-core',
    order: 1,
    name: 'The Core',
    prompt: 'E · Stir the outer core',
    blocked: '',
    action: 'You stir the memory. Deep inside the planet, the molten metal begins to churn.',
    fragmentId: 'outer-core',
  },
  {
    id: 'vault-dynamo',
    order: 2,
    name: 'The Dynamo',
    prompt: 'E · Let the currents flow',
    blocked: 'The metal is still. Something must set it moving first.',
    action: 'The moving metal drives electric currents. Lines of magnetic force bloom around the whole planet.',
    fragmentId: 'magnetic-field',
  },
  {
    id: 'vault-aperture',
    order: 3,
    name: 'The Aperture',
    prompt: 'E · Open the aperture to the Sun',
    blocked: 'There is no field yet for the Sun’s wind to meet.',
    action: 'The aperture opens. A stream of charged particles pours in from the Sun. Watch what the field does to it.',
    fragmentId: 'solar-wind',
  },
  {
    id: 'vault-air',
    order: 4,
    name: 'The Edge of the Air',
    prompt: 'E · Measure the edge of the air',
    blocked: 'The wind has not arrived yet.',
    action: 'Most of the wind is turned aside. But some still gets through, and the air at the planet’s edge slowly loses gas to space.',
    fragmentId: 'atmospheric-erosion',
  },
];

export const FIELD_SWITCH_ON = 'E · Switch the field off (a simplified model)';
export const FIELD_SWITCH_OFF = 'E · Switch the field back on';
export const EXIT_OPEN = 'E · Return to the Tribunal';
export const EXIT_CLOSED = 'The memory still has more to show.';
export const FIELD_OFF_NOTE =
  'With the field off in this simplified model, far more of the wind reaches the air. Earth’s real field reduces SOME of this erosion. It is not a perfect shield.';
export const FIELD_ON_NOTE = 'The field is on again: most of the wind is turned aside, but not all of it.';

export interface VaultState {
  done: StationId[];
  fieldOn: boolean;
}

export function createVaultState(): VaultState {
  return { done: [], fieldOn: true };
}

export function stationDef(id: StationId): StationDef {
  const s = STATIONS.find((d) => d.id === id);
  if (!s) throw new Error(`Unknown station: ${id}`);
  return s;
}

export function isStationId(id: string): id is StationId {
  return STATIONS.some((s) => s.id === id);
}

export function vaultComplete(state: VaultState): boolean {
  return STATIONS.every((s) => state.done.includes(s.id));
}

/** A station can be used once the one before it has been done. */
export function canUse(state: VaultState, id: StationId): boolean {
  const def = stationDef(id);
  return def.order === 1 || state.done.includes(STATIONS[def.order - 2]!.id);
}

/** The next station the player should go to, or null if all are done. */
export function nextStation(state: VaultState): StationDef | null {
  return STATIONS.find((s) => !state.done.includes(s.id)) ?? null;
}

export type StationOutcome = 'done' | 'blocked' | 'already-done' | 'field-off' | 'field-on';

export interface StationResult {
  state: VaultState;
  outcome: StationOutcome;
  caption: string;
  /** The evidence this use gave the player (only the first time). */
  fragmentId: string | null;
}

/** The player uses a station. The first time, it gives its evidence. */
export function useStation(state: VaultState, id: StationId): StationResult {
  const def = stationDef(id);
  if (!canUse(state, id)) return { state, outcome: 'blocked', caption: def.blocked, fragmentId: null };

  if (state.done.includes(id)) {
    // the last station doubles as the field switch, for comparing "with" and "without"
    if (id === 'vault-air') {
      const fieldOn = !state.fieldOn;
      return { state: { ...state, fieldOn }, outcome: fieldOn ? 'field-on' : 'field-off', caption: fieldOn ? FIELD_ON_NOTE : FIELD_OFF_NOTE, fragmentId: null };
    }
    return { state, outcome: 'already-done', caption: `${def.name}: ${fragmentById(def.fragmentId).name} is already in your satchel.`, fragmentId: null };
  }
  return { state: { ...state, done: [...state.done, id] }, outcome: 'done', caption: def.action, fragmentId: def.fragmentId };
}

/** What the memory should look like for a given state. */
export interface VaultLook {
  convection: boolean;
  fieldVisible: boolean;
  windOn: boolean;
  erosionVisible: boolean;
  fieldOn: boolean;
  portalOpen: boolean;
  stationsDone: StationId[];
}

export function vaultLook(state: VaultState): VaultLook {
  const has = (id: StationId) => state.done.includes(id);
  return {
    convection: has('vault-core'),
    fieldVisible: has('vault-dynamo') && state.fieldOn,
    windOn: has('vault-aperture'),
    erosionVisible: has('vault-air'),
    fieldOn: state.fieldOn,
    portalOpen: vaultComplete(state),
    stationsDone: [...state.done],
  };
}
