// EVIDENCE: what each piece of evidence is, in words a student can read. All science text comes from the existing, reviewed
// exhibit data (src/data/exhibit1.ts). Nothing is written again here, so the 3D game can never disagree with the science rules.

import { exhibit1 } from '../../data/exhibit1';
import type { EvidenceFragment, PathwayId } from '../../loom/types';

export const FRAGMENT_ORDER: readonly string[] = exhibit1.fragments.map((f) => f.id);

export function fragmentById(id: string): EvidenceFragment {
  const fragment = exhibit1.fragments.find((f) => f.id === id);
  if (!fragment) throw new Error(`Unknown evidence fragment: ${id}`);
  return fragment;
}

export function pathwayOfFragment(id: string): PathwayId {
  return fragmentById(id).pathwayId;
}

/** Collected evidence in a steady order (the order of the exhibit), whatever order the player found it in. */
export function sortEvidence(ids: readonly string[]): string[] {
  return [...ids].sort((a, b) => FRAGMENT_ORDER.indexOf(a) - FRAGMENT_ORDER.indexOf(b));
}

export interface EvidenceNote {
  heading: string;
  text: string;
}

/** The note shown when a piece of evidence is collected: what it is, in plain words, and what it does NOT prove. */
export function evidenceNote(id: string): EvidenceNote {
  const f = fragmentById(id);
  const caveat = f.caveat ? ` Keep in mind: ${f.caveat}` : '';
  return { heading: `EVIDENCE COLLECTED: ${f.name}`, text: `${f.studentExplanation}${caveat}` };
}
