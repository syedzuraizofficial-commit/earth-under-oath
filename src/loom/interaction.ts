// What the PLAYER does in the Loom, as plain functions (no screen code here).
//
// The screen (src/ui/loom.ts) only draws this state and forwards clicks to these functions.
// All science rules stay in validate.ts / progress.ts / exhibit1.ts: this file never decides
// what is scientifically correct, it only asks attemptConnection().
//
// Every function takes the old state and returns a NEW state (the old one is not changed).

import type { ExhibitDefinition, LoomProgress, Outcome, PathwayId, VerbId } from './types';
import { attemptConnection } from './progress';

export type FeedbackTone = 'success' | 'error' | 'info';

export interface Feedback {
  tone: FeedbackTone;
  /** Short title, e.g. "Right fragments, wrong relationship". */
  heading: string;
  /** The educational message from the validation logic. */
  text: string;
  /** Extra celebration lines, e.g. "Pathway complete: ...". */
  extraLines: string[];
  /** Which pathway was just completed by this attempt, if any. */
  pathwayCompleted: PathwayId | null;
  thesisSupported: boolean;
}

export interface LoomUiState {
  progress: LoomProgress;
  /** The fragment whose details are open (only one at a time). */
  inspectedId: string | null;
  /** The two selected fragments and the chosen relationship word. */
  fromId: string | null;
  toId: string | null;
  verb: VerbId | null;
  feedback: Feedback | null;
}

const HEADINGS: Record<Outcome, string> = {
  correct: 'Connection confirmed',
  'wrong-verb': 'Right fragments, wrong relationship',
  'wrong-direction': 'Right fragments, wrong direction',
  'wrong-pair': 'These fragments are not directly linked',
  'cross-pathway': 'Different pathways',
  'same-fragment': 'Cannot connect a fragment to itself',
  'unknown-fragment': 'Unknown fragment',
  'unknown-verb': 'Unknown relationship word',
};

export function createUiState(progress: LoomProgress): LoomUiState {
  return { progress, inspectedId: null, fromId: null, toId: null, verb: null, feedback: null };
}

/** Open a fragment’s details; clicking the open one again closes it. */
export function toggleInspect(state: LoomUiState, fragmentId: string): LoomUiState {
  return { ...state, inspectedId: state.inspectedId === fragmentId ? null : fragmentId };
}

/**
 * Select a fragment. The first one becomes “From”, the second becomes “To”.
 * Selecting a chosen fragment again removes it. If both slots are full, the new one replaces “To”.
 * Any fragment can be selected, even from different pathways: the validation logic decides what is valid.
 */
export function toggleSelect(state: LoomUiState, fragmentId: string): LoomUiState {
  if (state.fromId === fragmentId) return { ...state, fromId: null };
  if (state.toId === fragmentId) return { ...state, toId: null };
  if (state.fromId === null) return { ...state, fromId: fragmentId };
  return { ...state, toId: fragmentId };
}

export function chooseVerb(state: LoomUiState, verb: VerbId): LoomUiState {
  return { ...state, verb };
}

export function swapSelection(state: LoomUiState): LoomUiState {
  return { ...state, fromId: state.toId, toId: state.fromId };
}

/** Clear the current selection and the last message (progress is never cleared). */
export function clearSelection(state: LoomUiState): LoomUiState {
  return { ...state, fromId: null, toId: null, verb: null, feedback: null };
}

/** Test the connection the player has built. */
export function submitConnection(exhibit: ExhibitDefinition, state: LoomUiState): LoomUiState {
  if (state.fromId === null || state.toId === null || state.verb === null) {
    return {
      ...state,
      feedback: {
        tone: 'info',
        heading: 'Not ready yet',
        text: 'Choose a “From” fragment, a “To” fragment and a relationship word, then test the connection.',
        extraLines: [],
        pathwayCompleted: null,
        thesisSupported: false,
      },
    };
  }

  const outcome = attemptConnection(exhibit, state.progress, {
    source: state.fromId,
    destination: state.toId,
    verb: state.verb,
  });

  const extraLines: string[] = [];
  if (outcome.pathwayJustCompleted !== null) {
    const pathway = exhibit.pathways.find((p) => p.id === outcome.pathwayJustCompleted);
    if (pathway) extraLines.push(`Pathway complete: ${pathway.title}. ${pathway.contribution}`);
  }
  if (outcome.thesisJustSupported) {
    extraLines.push('All three pathways are complete. The central question is now supported by converging evidence.');
  }

  const correct = outcome.result.isCorrect;
  const alreadyMade = correct && !outcome.isNewConnection;

  const feedback: Feedback = {
    tone: !correct ? 'error' : alreadyMade ? 'info' : 'success',
    heading: alreadyMade ? 'Already connected' : HEADINGS[outcome.result.outcome],
    text: outcome.result.feedback,
    extraLines,
    pathwayCompleted: outcome.pathwayJustCompleted,
    thesisSupported: outcome.thesisJustSupported,
  };

  return {
    ...state,
    progress: outcome.progress,
    feedback,
    // After a correct connection start fresh. After a mistake keep the selection so the player can adjust it.
    ...(correct ? { fromId: null, toId: null, verb: null } : {}),
  };
}
