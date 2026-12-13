// Types for the Causality Loom data model.
//
// Plain-language summary:
//   - An EXHIBIT has several PATHWAYS (independent lines of evidence).
//   - Each pathway has EVIDENCE FRAGMENTS (the cards the player connects).
//   - A CONNECTION RULE says which two fragments may be linked and with which VERB.
//   - The player makes a CONNECTION ATTEMPT (source, destination, verb);
//     the game answers with a CONNECTION RESULT (correct or not, plus feedback).

export type PathwayId = 'geophysical' | 'atmospheric' | 'oceanic';

/** The small vocabulary of relationship words the player can choose from. */
export type VerbId =
  | 'produces'
  | 'interactsWith'
  | 'helpsReduce'
  | 'reactsWith'
  | 'accumulatesDuring'
  | 'incorporatesInto'
  | 'movesThrough'
  | 'exportsTo';

export interface Verb {
  id: VerbId;
  /** Text shown to the player, e.g. "Helps reduce". */
  label: string;
}

export interface SourceRef {
  id: string;
  title: string;
  publisher: string;
  url: string;
  /** Anything the player or student should know about this source (e.g. archived page). */
  note: string | null;
}

export interface EvidenceFragment {
  id: string;
  name: string;
  pathwayId: PathwayId;
  shortDescription: string;
  scientificExplanation: string;
  studentExplanation: string;
  sourceId: string;
  /** What this evidence does NOT prove, or what is still debated. Null if nothing needs saying. */
  caveat: string | null;
}

export interface ConnectionRule {
  id: string;
  pathwayId: PathwayId;
  source: string; // fragment id
  destination: string; // fragment id
  verb: VerbId;
  /** If true, the link is accepted in either direction (used for "interacts with" / "reacts with"). */
  eitherDirection?: boolean;
  /** One-sentence version of the relationship, e.g. "The core produces the field." */
  statement: string;
  /** WHY this connection is scientifically valid. Shown when the player gets it right. */
  explanation: string;
  /** Shown when the two fragments are right but the verb is wrong. Should hint, not just give the answer. */
  wrongVerbFeedback: string;
}

/** A tempting but wrong link between two fragments of the same pathway, with its own feedback. */
export interface Misconnection {
  fragmentA: string;
  fragmentB: string;
  feedback: string;
}

export interface Pathway {
  id: PathwayId;
  title: string;
  summary: string;
  /** What this pathway adds to the central question once completed. */
  contribution: string;
  /** Reminder that this pathway stands on its own. */
  independenceNote: string;
}

export interface Thesis {
  question: string;
  /** Shown only when ALL pathways are complete. */
  supportedStatement: string;
  /** Always true to the science: this is convergence of evidence, not one causal chain. */
  convergenceNote: string;
}

export interface ExhibitDefinition {
  id: string;
  title: string;
  thesis: Thesis;
  pathways: Pathway[];
  fragments: EvidenceFragment[];
  verbs: Verb[];
  rules: ConnectionRule[];
  misconnections: Misconnection[];
  sources: SourceRef[];
}

// ---- Validation results -------------------------------------------------

export interface ConnectionAttempt {
  source: string;
  destination: string;
  verb: VerbId;
}

export type Outcome =
  | 'correct'
  | 'wrong-verb' // right fragments, wrong relationship word
  | 'wrong-direction' // right fragments, cause and effect reversed
  | 'wrong-pair' // same pathway, but these two are not linked
  | 'cross-pathway' // fragments from different pathways
  | 'same-fragment'
  | 'unknown-fragment'
  | 'unknown-verb';

export interface ConnectionResult {
  outcome: Outcome;
  isCorrect: boolean;
  feedback: string;
  /** Which rule was matched (only for correct and wrong-verb results). */
  ruleId: string | null;
  /** The pathway involved (null when fragments are unknown or from different pathways). */
  pathwayId: PathwayId | null;
}

// ---- Progress -----------------------------------------------------------

/** Plain data (easy to save later). It stores the ids of the rules the player has completed. */
export interface LoomProgress {
  madeConnections: string[];
}

export interface PathwayStatus {
  pathwayId: PathwayId;
  title: string;
  connectionsMade: number;
  connectionsRequired: number;
  complete: boolean;
  madeRuleIds: string[];
}

export type ThesisState = 'unsupported' | 'partial' | 'supported';

export interface ThesisStatus {
  state: ThesisState;
  /** True only when every pathway is complete. */
  supported: boolean;
  completePathways: PathwayId[];
  incompletePathways: PathwayId[];
  question: string;
  /** The conclusion text, or null until the thesis is supported. */
  statement: string | null;
  convergenceNote: string;
}

export interface LoomSnapshot {
  pathways: PathwayStatus[];
  thesis: ThesisStatus;
}

export interface AttemptOutcome {
  progress: LoomProgress;
  result: ConnectionResult;
  /** False if the player repeated a connection they had already made. */
  isNewConnection: boolean;
  pathwayJustCompleted: PathwayId | null;
  thesisJustSupported: boolean;
}
