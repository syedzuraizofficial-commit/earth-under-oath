// Progress tracking: which connections the player has made, which pathways are complete,
// and whether the central thesis is supported.
//
// Progress is plain data (a list of rule ids). Every function returns a NEW object instead
// of changing the old one, which makes bugs easier to find and saving easier later.
//
// How completion works:
//   * A pathway is complete when the player has made every connection rule in that pathway.
//   * The central thesis is supported ONLY when every pathway is complete.
//   * Pathways never affect each other: completing one never completes another.

import type {
  AttemptOutcome,
  ConnectionAttempt,
  ExhibitDefinition,
  LoomProgress,
  LoomSnapshot,
  PathwayId,
  PathwayStatus,
  ThesisStatus,
} from './types';
import { checkConnection } from './validate';

export function createProgress(): LoomProgress {
  return { madeConnections: [] };
}

export function getPathwayStatus(exhibit: ExhibitDefinition, progress: LoomProgress, pathwayId: PathwayId): PathwayStatus {
  const rulesInPathway = exhibit.rules.filter((r) => r.pathwayId === pathwayId);
  const madeRuleIds = rulesInPathway.filter((r) => progress.madeConnections.includes(r.id)).map((r) => r.id);
  const title = exhibit.pathways.find((p) => p.id === pathwayId)?.title ?? pathwayId;
  return {
    pathwayId,
    title,
    connectionsMade: madeRuleIds.length,
    connectionsRequired: rulesInPathway.length,
    // A pathway with no rules is never "complete" (that would be a data mistake).
    complete: rulesInPathway.length > 0 && madeRuleIds.length === rulesInPathway.length,
    madeRuleIds,
  };
}

export function getThesisStatus(exhibit: ExhibitDefinition, progress: LoomProgress): ThesisStatus {
  const statuses = exhibit.pathways.map((p) => getPathwayStatus(exhibit, progress, p.id));
  const completePathways = statuses.filter((s) => s.complete).map((s) => s.pathwayId);
  const incompletePathways = statuses.filter((s) => !s.complete).map((s) => s.pathwayId);
  const supported = statuses.length > 0 && incompletePathways.length === 0;
  return {
    state: supported ? 'supported' : completePathways.length > 0 ? 'partial' : 'unsupported',
    supported,
    completePathways,
    incompletePathways,
    question: exhibit.thesis.question,
    statement: supported ? exhibit.thesis.supportedStatement : null,
    convergenceNote: exhibit.thesis.convergenceNote,
  };
}

/** Everything a future screen needs to draw the current state of the Loom. */
export function getLoomSnapshot(exhibit: ExhibitDefinition, progress: LoomProgress): LoomSnapshot {
  return {
    pathways: exhibit.pathways.map((p) => getPathwayStatus(exhibit, progress, p.id)),
    thesis: getThesisStatus(exhibit, progress),
  };
}

/** The main entry point: the player tries a connection; we check it and update progress. */
export function attemptConnection(
  exhibit: ExhibitDefinition,
  progress: LoomProgress,
  attempt: ConnectionAttempt,
): AttemptOutcome {
  const result = checkConnection(exhibit, attempt);

  // Wrong answers never change progress.
  if (!result.isCorrect || result.ruleId === null) {
    return { progress, result, isNewConnection: false, pathwayJustCompleted: null, thesisJustSupported: false };
  }

  const rule = exhibit.rules.find((r) => r.id === result.ruleId);
  if (!rule) {
    return { progress, result, isNewConnection: false, pathwayJustCompleted: null, thesisJustSupported: false };
  }

  if (progress.madeConnections.includes(rule.id)) {
    return {
      progress,
      result: { ...result, feedback: `You have already made this connection. ${rule.statement}` },
      isNewConnection: false,
      pathwayJustCompleted: null,
      thesisJustSupported: false,
    };
  }

  const wasComplete = getPathwayStatus(exhibit, progress, rule.pathwayId).complete;
  const wasSupported = getThesisStatus(exhibit, progress).supported;

  const next: LoomProgress = { madeConnections: [...progress.madeConnections, rule.id] };

  const nowComplete = getPathwayStatus(exhibit, next, rule.pathwayId).complete;
  const nowSupported = getThesisStatus(exhibit, next).supported;

  return {
    progress: next,
    result,
    isNewConnection: true,
    pathwayJustCompleted: !wasComplete && nowComplete ? rule.pathwayId : null,
    thesisJustSupported: !wasSupported && nowSupported,
  };
}
