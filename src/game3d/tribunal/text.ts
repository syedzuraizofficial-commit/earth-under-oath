// EVERY WORD THE PLAYER READS IN THE COURTROOM lives in this one file, so it is easy to find and change.
//
// IMPORTANT: this wording is PROVISIONAL. It was drafted by Claude (AI) from the director's provisional story direction
// (the Arbiter of Measures, the Last Cartographer, "Why should Earth be preserved?"). The student and Gemini should rewrite it.

import type { ShotFocus } from './shots';

export const ARBITER_NAME = 'THE ARBITER OF MEASURES';
export const TITLE = 'EARTH UNDER OATH';
export const SUBTITLE = 'The Case for a Living World';
export const START_BUTTON = 'Enter the Tribunal';
export const START_HINT = 'Mouse and keyboard. The mouse is captured when you start; press Esc to release it.';

export interface OpeningLine {
  speaker: string;
  text: string;
  /** Where the camera looks while this line is spoken. */
  focus: ShotFocus;
}

/** The indictment. Short on purpose: it plays in about 35 seconds on its own, and can be skipped. */
export const OPENING_LINES: readonly OpeningLine[] = [
  {
    speaker: ARBITER_NAME,
    text: 'Earth. Third world of a minor star. You are summoned before the Tribunal of Measures.',
    focus: 'earth',
  },
  {
    speaker: ARBITER_NAME,
    text: 'The charge: it consumes more than it returns. It breeds disorder. And in the end, it vanishes.',
    focus: 'earth',
  },
  {
    speaker: ARBITER_NAME,
    text: 'Everything in this universe is weighed. What cannot be measured is not kept.',
    focus: 'arbiter',
  },
  {
    speaker: ARBITER_NAME,
    text: 'Earth has no advocate. Cartographer, you alone remember its maps. Tell me why it should be preserved.',
    focus: 'arbiter',
  },
  {
    speaker: ARBITER_NAME,
    text: 'Three sealed archives hold its memories. The first, the Core Vault, will answer your oath. Bring me evidence.',
    focus: 'coreDoor',
  },
];

export const DIALOGUE_HINT = 'E / Space / click: continue     Enter: skip';

export const CONTROLS_HINT = 'W A S D move · mouse look · E inspect · Esc frees the mouse';

/** Short notes shown when the player inspects something. */
export const CAPTIONS = {
  earth: 'EARTH. Oceans, living green, a thin blue line of air. Small, measured, and still turning.',
  loom: 'THE CAUSALITY LOOM. Dormant. Evidence from the sealed memories will be woven here, thread by thread.',
  arbiter: 'THE ARBITER: “The charge stands. Wasteful. Disordered. Temporary. Answer it.”',
  'door-core-vault':
    'I · THE CORE VAULT. The first memory. Its seal is thin, as if something inside is still turning. [Prototype: this vault opens in the next build.]',
  'door-first-breath': 'II · THE FIRST BREATH. Sealed. A memory of the air itself waits behind this door.',
  'door-oceans-secret': 'III · THE OCEAN’S SECRET. Sealed. Something deep and slow is stored here.',
} as const;

export const PROMPTS = {
  earth: 'E · Inspect the Earth',
  loom: 'E · Inspect the Loom',
  arbiter: 'E · Face the Arbiter',
  'door-core-vault': 'E · Inspect Door I: The Core Vault',
  'door-first-breath': 'E · Inspect Door II: The First Breath',
  'door-oceans-secret': 'E · Inspect Door III: The Ocean’s Secret',
} as const;

export const OBJECTIVES = {
  earth: 'Walk to the Earth and look closely. (E to inspect)',
  doors: (inspected: number) => `Examine the three archive doors. (${inspected} of 3)`,
  coreVault: 'Go to Door I, the Core Vault. (Its puzzle arrives in the next build.)',
} as const;

export const PAUSED_HINT = 'Click the picture to continue.';
