// THE LOOM AS A MACHINE. The player works the physical Loom table with three controls and a lever:
//   the FROM socket and the TO socket (each press places the next piece of evidence the player has collected),
//   the VERB dial (each press turns it to the next relationship word),
//   the LEVER (tests the connection).
// The test itself is the existing, reviewed validation in src/loom (the same one the 2D game uses). This file adds nothing
// to the science: it only turns "press a control" into a call to that validation.

import { exhibit1 } from '../../data/exhibit1';
import { createUiState, submitConnection, type Feedback, type LoomUiState } from '../../loom/interaction';
import { createProgress } from '../../loom/progress';
import type { VerbId } from '../../loom/types';
import { fragmentById, sortEvidence } from './evidence';

export type Socket = 'from' | 'to';

export interface LoomRigState {
  ui: LoomUiState;
}

export function createRig(): LoomRigState {
  return { ui: createUiState(createProgress()) };
}

const verbIds = (): VerbId[] => exhibit1.verbs.map((v) => v.id);

export function verbLabel(verb: VerbId | null): string {
  if (verb === null) return 'not chosen';
  return exhibit1.verbs.find((v) => v.id === verb)?.label ?? verb;
}

/** Each press moves a socket to the next collected piece of evidence, then back to empty. */
export function cycleSocket(rig: LoomRigState, socket: Socket, collected: readonly string[]): LoomRigState {
  const options = sortEvidence(collected);
  if (options.length === 0) return rig;
  const current = socket === 'from' ? rig.ui.fromId : rig.ui.toId;
  const index = current === null ? -1 : options.indexOf(current);
  const next = index + 1 >= options.length ? null : options[index + 1]!;
  return { ui: { ...rig.ui, feedback: null, ...(socket === 'from' ? { fromId: next } : { toId: next }) } };
}

/** Each press turns the dial to the next relationship word (and round again). */
export function cycleVerb(rig: LoomRigState): LoomRigState {
  const verbs = verbIds();
  const index = rig.ui.verb === null ? -1 : verbs.indexOf(rig.ui.verb);
  return { ui: { ...rig.ui, feedback: null, verb: verbs[(index + 1) % verbs.length]! } };
}

/** Pull the lever: test the connection with the existing validation. */
export function pull(rig: LoomRigState): LoomRigState {
  return { ui: submitConnection(exhibit1, rig.ui) };
}

export function madeConnections(rig: LoomRigState): string[] {
  return rig.ui.progress.madeConnections;
}

export function lastFeedback(rig: LoomRigState): Feedback | null {
  return rig.ui.feedback;
}

/** The prompt shown while the player looks at one of the controls. */
export function controlPrompt(rig: LoomRigState, control: 'from' | 'to' | 'dial' | 'lever', collected: readonly string[]): string {
  if (control === 'lever') return 'E · Pull the lever: weave the connection';
  if (control === 'dial') return `E · Turn the dial. Relationship: ${verbLabel(rig.ui.verb)}`;
  if (collected.length === 0) return 'The socket is empty. Collect evidence from a memory first.';
  const id = control === 'from' ? rig.ui.fromId : rig.ui.toId;
  const name = id === null ? 'empty' : fragmentById(id).name;
  return `E · ${control === 'from' ? 'FROM' : 'TO'} socket: ${name}`;
}
