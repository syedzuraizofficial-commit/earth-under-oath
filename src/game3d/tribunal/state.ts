// What the player has done in the courtroom, and what to tell them to do next. Pure logic.

import { DOORS, type DoorId } from './layout';
import { CAPTIONS, OBJECTIVES, PROMPTS } from './text';

export type InspectableId = 'earth' | 'loom' | 'arbiter' | `door-${DoorId}`;

export interface InspectableDef {
  id: InspectableId;
  prompt: string;
  caption: string;
  /** How close (in metres) the player must be for the prompt to appear. */
  reach: number;
}

export const INSPECTABLES: readonly InspectableDef[] = [
  { id: 'earth', prompt: PROMPTS.earth, caption: CAPTIONS.earth, reach: 6.5 }, // you have to walk up to it
  { id: 'loom', prompt: PROMPTS.loom, caption: CAPTIONS.loom, reach: 3.2 },
  { id: 'arbiter', prompt: PROMPTS.arbiter, caption: CAPTIONS.arbiter, reach: 40 }, // it looms over the whole room
  { id: 'door-core-vault', prompt: PROMPTS['door-core-vault'], caption: CAPTIONS['door-core-vault'], reach: 4 },
  { id: 'door-first-breath', prompt: PROMPTS['door-first-breath'], caption: CAPTIONS['door-first-breath'], reach: 4 },
  { id: 'door-oceans-secret', prompt: PROMPTS['door-oceans-secret'], caption: CAPTIONS['door-oceans-secret'], reach: 4 },
];

export function inspectableDef(id: InspectableId): InspectableDef {
  const def = INSPECTABLES.find((d) => d.id === id);
  if (!def) throw new Error(`Unknown inspectable: ${id}`);
  return def;
}

export interface TribunalState {
  openingFinished: boolean;
  inspected: InspectableId[];
}

export function createTribunalState(): TribunalState {
  return { openingFinished: false, inspected: [] };
}

export function finishOpening(state: TribunalState): TribunalState {
  return { ...state, openingFinished: true };
}

export interface InspectResult {
  state: TribunalState;
  caption: string;
  firstTime: boolean;
}

export function inspect(state: TribunalState, id: InspectableId): InspectResult {
  const def = inspectableDef(id);
  const firstTime = !state.inspected.includes(id);
  return {
    state: firstTime ? { ...state, inspected: [...state.inspected, id] } : state,
    caption: def.caption,
    firstTime,
  };
}

export function doorInspectedCount(state: TribunalState): number {
  return DOORS.filter((d) => state.inspected.includes(`door-${d.id}`)).length;
}

/** The one-line goal shown in the corner. */
export function objectiveFor(state: TribunalState): string | null {
  if (!state.openingFinished) return null;
  if (!state.inspected.includes('earth')) return OBJECTIVES.earth;
  const doors = doorInspectedCount(state);
  if (doors < DOORS.length) return OBJECTIVES.doors(doors);
  return OBJECTIVES.coreVault;
}

/** Only the first memory can be opened for now. */
export function doorIsAvailable(id: DoorId): boolean {
  return DOORS.find((d) => d.id === id)?.available ?? false;
}
