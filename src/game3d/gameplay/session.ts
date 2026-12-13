// THE GAME SESSION: everything the player has done so far, and what happens when they press E on something.
// Pure logic (no Babylon). The 3D scene asks it "what happens?" and then draws the answer.
//
// The loop it runs:  investigate (the Core Vault stations)  ->  analyse (each piece of evidence comes with a plain-words note and
// a caution)  ->  connect (the Loom machine, using the existing science validation)  ->  and later: defend, decide.

import { checkConnection } from '../../loom/validate';
import { exhibit1 } from '../../data/exhibit1';
import type { Feedback } from '../../loom/interaction';
import type { Outcome, PathwayId, VerbId } from '../../loom/types';
import { inspect, inspectableDef, type InspectableId, type TribunalState } from '../tribunal/state';
import { evidenceNote, sortEvidence } from './evidence';
import {
  controlPrompt,
  createRig,
  cycleSocket,
  cycleVerb,
  lastFeedback,
  madeConnections,
  pull,
  verbLabel,
  type LoomRigState,
} from './loomRig';
import { BEAT_FIRST_PATHWAY, DOOR_CORE_VAULT_CAPTION, OBJECTIVE, type BeatLine } from './text';
import {
  EXIT_CLOSED,
  EXIT_OPEN,
  FIELD_SWITCH_OFF,
  FIELD_SWITCH_ON,
  STATIONS,
  createVaultState,
  isStationId,
  nextStation,
  stationDef,
  useStation,
  vaultComplete,
  vaultLook,
  type StationId,
  type VaultLook,
  type VaultState,
} from './vault';

export type Zone = 'tribunal' | 'vault';
export type LoomControl = 'loom-from' | 'loom-to' | 'loom-dial' | 'loom-lever';
export type GameId = InspectableId | LoomControl | StationId | 'vault-exit';

export const LOOM_CONTROLS: readonly LoomControl[] = ['loom-from', 'loom-to', 'loom-dial', 'loom-lever'];
export const VAULT_IDS: readonly GameId[] = [...STATIONS.map((s) => s.id), 'vault-exit'];

/** How near (metres) the player must be for the prompt to appear, for the new interactables. */
export function reachOf(id: GameId): number {
  if (id.startsWith('loom-')) return 3.4;
  if (id === 'vault-exit') return 3.5;
  if (isStationId(id)) return 2.8;
  return inspectableDef(id as InspectableId).reach;
}

export type LedgerTone = 'success' | 'error' | 'info';
export interface Ledger {
  tone: LedgerTone;
  heading: string;
  text: string;
  extraLines: string[];
}

export type Effect =
  | { kind: 'zone'; to: Zone }
  | { kind: 'beat'; lines: readonly BeatLine[] }
  | { kind: 'collect'; fragmentId: string }
  | { kind: 'loom-accept'; ruleId: string }
  | { kind: 'loom-reject'; outcome: Outcome };

export interface Interaction {
  caption: string | null;
  ledger: Ledger | null;
  effects: Effect[];
}

export interface Snapshot {
  zone: Zone;
  vault: VaultLook;
  loom: { collected: string[]; made: string[]; fromId: string | null; toId: string | null; verb: VerbId | null };
  pathwaysComplete: PathwayId[];
}

export interface SessionStats {
  correct: number;
  wrong: number;
}

const NOTHING: Interaction = { caption: null, ledger: null, effects: [] };

export class GameSession {
  private zoneNow: Zone = 'tribunal';
  private tribunal: TribunalState = { openingFinished: false, inspected: [] };
  private vault: VaultState = createVaultState();
  private rig: LoomRigState = createRig();
  private collected: string[] = [];
  private complete: PathwayId[] = [];
  private counts: SessionStats = { correct: 0, wrong: 0 };

  zone(): Zone {
    return this.zoneNow;
  }

  /** The opening is over: the player is in control. */
  startPlaying(): void {
    this.tribunal = { ...this.tribunal, openingFinished: true };
  }

  inspected(): InspectableId[] {
    return [...this.tribunal.inspected];
  }

  evidence(): string[] {
    return sortEvidence(this.collected);
  }

  pathwaysComplete(): PathwayId[] {
    return [...this.complete];
  }

  stats(): SessionStats {
    return { ...this.counts };
  }

  snapshot(): Snapshot {
    return {
      zone: this.zoneNow,
      vault: vaultLook(this.vault),
      loom: {
        collected: this.evidence(),
        made: madeConnections(this.rig),
        fromId: this.rig.ui.fromId,
        toId: this.rig.ui.toId,
        verb: this.rig.ui.verb,
      },
      pathwaysComplete: this.pathwaysComplete(),
    };
  }

  /** The one-line goal shown in the corner. */
  objective(): string | null {
    if (!this.tribunal.openingFinished) return null;
    if (this.zoneNow === 'vault') {
      if (vaultComplete(this.vault)) return OBJECTIVE.leaveVault;
      const next = nextStation(this.vault);
      return next ? OBJECTIVE.stations[next.id] : null;
    }
    if (!this.tribunal.inspected.includes('earth')) return OBJECTIVE.earth;
    if (this.complete.includes('geophysical')) return OBJECTIVE.firstDone;
    if (!vaultComplete(this.vault)) return OBJECTIVE.enterVault;
    return OBJECTIVE.weave;
  }

  /** The prompt shown while the player looks at something. */
  prompt(id: GameId): string {
    if (id === 'loom-from') return controlPrompt(this.rig, 'from', this.collected);
    if (id === 'loom-to') return controlPrompt(this.rig, 'to', this.collected);
    if (id === 'loom-dial') return controlPrompt(this.rig, 'dial', this.collected);
    if (id === 'loom-lever') return controlPrompt(this.rig, 'lever', this.collected);
    if (id === 'vault-exit') return vaultComplete(this.vault) ? EXIT_OPEN : EXIT_CLOSED;
    if (isStationId(id)) {
      const def = stationDef(id);
      if (!this.vault.done.includes(id)) return def.prompt;
      if (id === 'vault-air') return this.vault.fieldOn ? FIELD_SWITCH_ON : FIELD_SWITCH_OFF;
      return `${def.name}: done`;
    }
    return inspectableDef(id as InspectableId).prompt;
  }

  /** The player pressed E on something. */
  interact(id: GameId): Interaction {
    if (!this.tribunal.openingFinished) return NOTHING;

    if (isStationId(id)) return this.useVaultStation(id);
    if (id === 'vault-exit') return this.leaveVault();
    if (id === 'loom-from' || id === 'loom-to') return this.placeEvidence(id === 'loom-from' ? 'from' : 'to');
    if (id === 'loom-dial') {
      this.rig = cycleVerb(this.rig);
      return { caption: `Relationship: ${verbLabel(this.rig.ui.verb)}`, ledger: null, effects: [] };
    }
    if (id === 'loom-lever') return this.pullLever();
    return this.inspectOrEnter(id as InspectableId);
  }

  // ---- the original inspections, and the way into the Core Vault ----
  private inspectOrEnter(id: InspectableId): Interaction {
    const result = inspect(this.tribunal, id);
    this.tribunal = result.state;
    if (id === 'door-core-vault' && this.zoneNow === 'tribunal') {
      this.zoneNow = 'vault';
      return { caption: DOOR_CORE_VAULT_CAPTION, ledger: null, effects: [{ kind: 'zone', to: 'vault' }] };
    }
    return { caption: result.caption, ledger: null, effects: [] };
  }

  // ---- the Core Vault ----
  private useVaultStation(id: StationId): Interaction {
    const result = useStation(this.vault, id);
    this.vault = result.state;
    if (result.outcome === 'done' && result.fragmentId) {
      if (!this.collected.includes(result.fragmentId)) this.collected.push(result.fragmentId);
      const note = evidenceNote(result.fragmentId);
      return {
        caption: null,
        ledger: { tone: 'success', heading: note.heading, text: `${result.caption} ${note.text}`, extraLines: [] },
        effects: [{ kind: 'collect', fragmentId: result.fragmentId }],
      };
    }
    return { caption: result.caption, ledger: null, effects: [] };
  }

  private leaveVault(): Interaction {
    if (!vaultComplete(this.vault)) return { caption: EXIT_CLOSED, ledger: null, effects: [] };
    this.zoneNow = 'tribunal';
    return { caption: null, ledger: null, effects: [{ kind: 'zone', to: 'tribunal' }] };
  }

  // ---- the Loom machine ----
  private placeEvidence(socket: 'from' | 'to'): Interaction {
    if (this.collected.length === 0) {
      return { caption: controlPrompt(this.rig, socket, this.collected), ledger: null, effects: [] };
    }
    this.rig = cycleSocket(this.rig, socket, this.collected);
    return { caption: this.prompt(socket === 'from' ? 'loom-from' : 'loom-to').replace(/^E · /, ''), ledger: null, effects: [] };
  }

  private pullLever(): Interaction {
    const { fromId, toId, verb } = this.rig.ui;
    const outcome = fromId && toId && verb ? checkConnection(exhibit1, { source: fromId, destination: toId, verb }).outcome : null;
    const before = madeConnections(this.rig).length;
    this.rig = pull(this.rig);
    const feedback: Feedback | null = lastFeedback(this.rig);
    if (!feedback) return NOTHING;

    const effects: Effect[] = [];
    const made = madeConnections(this.rig);
    if (made.length > before) {
      this.counts.correct += 1;
      effects.push({ kind: 'loom-accept', ruleId: made[made.length - 1]! });
    } else if (feedback.tone === 'error' && outcome) {
      this.counts.wrong += 1;
      effects.push({ kind: 'loom-reject', outcome });
    }
    if (feedback.pathwayCompleted && !this.complete.includes(feedback.pathwayCompleted)) {
      this.complete.push(feedback.pathwayCompleted);
      if (feedback.pathwayCompleted === 'geophysical') effects.push({ kind: 'beat', lines: BEAT_FIRST_PATHWAY });
    }
    return {
      caption: null,
      ledger: { tone: feedback.tone, heading: feedback.heading, text: feedback.text, extraLines: feedback.extraLines },
      effects,
    };
  }
}
