// WORDS for the new gameplay (the Core Vault, the Loom machine, the Arbiter's reactions).
// PROVISIONAL: drafted by Claude (AI). The student and Gemini should rewrite them. The SCIENCE text is not here: it comes
// from src/data/exhibit1.ts, which has been reviewed.

import { ARBITER_NAME } from '../tribunal/text';

export interface BeatLine {
  speaker: string;
  text: string;
}

export const OBJECTIVE = {
  earth: 'Walk to the Earth and look closely. (E to inspect)',
  enterVault: 'Enter the Core Vault: Door I, on your left.',
  weave: 'Weave the evidence on the Loom table. Place two pieces, choose how they relate, pull the lever.',
  firstDone: 'The first testimony is accepted. The next memory opens in the next build.',
  // inside the vault
  stations: {
    'vault-core': 'Find the glowing station on the south side and stir the core.',
    'vault-dynamo': 'Follow the evidence: let the currents flow at the next station.',
    'vault-aperture': 'Open the aperture to the Sun at the eastern station.',
    'vault-air': 'Measure the edge of the air at the last station.',
  },
  leaveVault: 'You have everything. Step through the glowing gate to return to the Tribunal.',
} as const;

export const DOOR_CORE_VAULT_CAPTION = 'I · THE CORE VAULT. The first memory. Its seal is broken. Step through.';

/** The Arbiter reacts when the first pathway of evidence has been woven together. */
export const BEAT_FIRST_PATHWAY: readonly BeatLine[] = [
  { speaker: ARBITER_NAME, text: 'The field turns aside most of the wind. Not all of it. I note this.' },
  { speaker: ARBITER_NAME, text: 'One charge answered, in part. Two memories remain sealed. Continue, Cartographer.' },
];
