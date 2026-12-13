// Connection validation. Pure functions: same input always gives the same output,
// and nothing here touches the screen, so it is easy to test.
//
// A connection is correct only if ALL THREE match one rule:
//   1. the right source fragment,
//   2. the right destination fragment,
//   3. the right relationship verb.

import type {
  ConnectionAttempt,
  ConnectionResult,
  ConnectionRule,
  EvidenceFragment,
  ExhibitDefinition,
  Outcome,
  Pathway,
  PathwayId,
} from './types';

export function findFragment(exhibit: ExhibitDefinition, id: string): EvidenceFragment | undefined {
  return exhibit.fragments.find((f) => f.id === id);
}

export function findPathway(exhibit: ExhibitDefinition, id: PathwayId): Pathway | undefined {
  return exhibit.pathways.find((p) => p.id === id);
}

/** Find the rule that joins these two fragments (this exact order, or either order if the rule allows it). */
function findRuleForPair(exhibit: ExhibitDefinition, source: string, destination: string): ConnectionRule | undefined {
  return exhibit.rules.find(
    (r) =>
      (r.source === source && r.destination === destination) ||
      (r.eitherDirection === true && r.source === destination && r.destination === source),
  );
}

function makeResult(
  outcome: Outcome,
  feedback: string,
  pathwayId: PathwayId | null,
  ruleId: string | null = null,
): ConnectionResult {
  return { outcome, isCorrect: outcome === 'correct', feedback, ruleId, pathwayId };
}

export function checkConnection(exhibit: ExhibitDefinition, attempt: ConnectionAttempt): ConnectionResult {
  const from = findFragment(exhibit, attempt.source);
  const to = findFragment(exhibit, attempt.destination);

  // 1. Basic sanity checks.
  if (!from || !to) {
    return makeResult('unknown-fragment', 'One of those evidence fragments does not exist in this exhibit.', null);
  }
  if (!exhibit.verbs.some((v) => v.id === attempt.verb)) {
    return makeResult('unknown-verb', 'That relationship word is not part of this exhibit’s vocabulary.', null);
  }
  if (from.id === to.id) {
    return makeResult(
      'same-fragment',
      `“${from.name}” cannot be connected to itself. A cause-and-effect link needs two different pieces of evidence.`,
      from.pathwayId,
    );
  }

  // 2. Different pathways: never connected, because they are independent lines of evidence.
  if (from.pathwayId !== to.pathwayId) {
    const pathA = findPathway(exhibit, from.pathwayId)?.title ?? from.pathwayId;
    const pathB = findPathway(exhibit, to.pathwayId)?.title ?? to.pathwayId;
    return makeResult(
      'cross-pathway',
      `“${from.name}” belongs to the ${pathA} pathway and “${to.name}” belongs to the ${pathB} pathway. ` +
        'These are separate lines of evidence, and this exhibit does not claim that one causes the other. ' +
        'Complete each pathway on its own: together they support the central question, but only as separate evidence.',
      null,
    );
  }

  const pathway = findPathway(exhibit, from.pathwayId);
  const pathwayTitle = pathway?.title ?? from.pathwayId;

  // 3. Right two fragments? Then check the verb.
  const rule = findRuleForPair(exhibit, from.id, to.id);
  if (rule) {
    if (attempt.verb === rule.verb) {
      return makeResult('correct', `${rule.statement} ${rule.explanation}`, rule.pathwayId, rule.id);
    }
    return makeResult('wrong-verb', rule.wrongVerbFeedback, rule.pathwayId, rule.id);
  }

  // 4. Right two fragments but backwards?
  const reversed = exhibit.rules.find((r) => r.source === to.id && r.destination === from.id);
  if (reversed) {
    return makeResult(
      'wrong-direction',
      `Right pair of fragments, but cause and effect run the other way. Try starting from “${to.name}”.`,
      reversed.pathwayId,
    );
  }

  // 5. A known tempting mistake? It has its own feedback.
  const mistake = exhibit.misconnections.find(
    (m) =>
      (m.fragmentA === from.id && m.fragmentB === to.id) || (m.fragmentA === to.id && m.fragmentB === from.id),
  );
  if (mistake) {
    return makeResult('wrong-pair', mistake.feedback, from.pathwayId);
  }

  // 6. Anything else in the same pathway.
  return makeResult(
    'wrong-pair',
    `There is no direct link between “${from.name}” and “${to.name}” in the ${pathwayTitle} pathway. ` +
      `Re-read what “${from.name}” does: ${from.studentExplanation}`,
    from.pathwayId,
  );
}

/**
 * Checks an exhibit's data for mistakes and returns a list of problems (empty = all good).
 * Run by the tests, and handy when you edit the content yourself.
 */
export function findDataProblems(exhibit: ExhibitDefinition): string[] {
  const problems: string[] = [];
  const fragmentIds = new Set<string>();
  const pathwayIds = new Set(exhibit.pathways.map((p) => p.id));
  const sourceIds = new Set(exhibit.sources.map((s) => s.id));
  const verbIds = new Set(exhibit.verbs.map((v) => v.id));

  for (const f of exhibit.fragments) {
    if (fragmentIds.has(f.id)) problems.push(`Duplicate fragment id: ${f.id}`);
    fragmentIds.add(f.id);
    if (!pathwayIds.has(f.pathwayId)) problems.push(`Fragment ${f.id} uses unknown pathway ${f.pathwayId}`);
    if (!sourceIds.has(f.sourceId)) problems.push(`Fragment ${f.id} uses unknown source ${f.sourceId}`);
    for (const [label, text] of [
      ['name', f.name],
      ['shortDescription', f.shortDescription],
      ['scientificExplanation', f.scientificExplanation],
      ['studentExplanation', f.studentExplanation],
    ] as const) {
      if (text.trim() === '') problems.push(`Fragment ${f.id} has an empty ${label}`);
    }
  }

  const ruleIds = new Set<string>();
  for (const r of exhibit.rules) {
    if (ruleIds.has(r.id)) problems.push(`Duplicate rule id: ${r.id}`);
    ruleIds.add(r.id);
    const from = findFragment(exhibit, r.source);
    const to = findFragment(exhibit, r.destination);
    if (!from) problems.push(`Rule ${r.id} uses unknown source fragment ${r.source}`);
    if (!to) problems.push(`Rule ${r.id} uses unknown destination fragment ${r.destination}`);
    if (from && to) {
      if (from.pathwayId !== to.pathwayId) problems.push(`Rule ${r.id} links two different pathways (not allowed)`);
      if (from.pathwayId !== r.pathwayId) problems.push(`Rule ${r.id} says pathway ${r.pathwayId} but its fragments are in ${from.pathwayId}`);
    }
    if (!verbIds.has(r.verb)) problems.push(`Rule ${r.id} uses unknown verb ${r.verb}`);
    for (const [label, text] of [
      ['statement', r.statement],
      ['explanation', r.explanation],
      ['wrongVerbFeedback', r.wrongVerbFeedback],
    ] as const) {
      if (text.trim() === '') problems.push(`Rule ${r.id} has an empty ${label}`);
    }
  }

  // Two rules should never cover the same pair of fragments.
  for (const r of exhibit.rules) {
    const clash = exhibit.rules.find(
      (o) => o.id !== r.id && ((o.source === r.source && o.destination === r.destination) || (o.source === r.destination && o.destination === r.source)),
    );
    if (clash) problems.push(`Rules ${r.id} and ${clash.id} cover the same pair of fragments`);
  }

  for (const m of exhibit.misconnections) {
    const a = findFragment(exhibit, m.fragmentA);
    const b = findFragment(exhibit, m.fragmentB);
    if (!a || !b) {
      problems.push(`Misconnection ${m.fragmentA}/${m.fragmentB} uses an unknown fragment`);
      continue;
    }
    if (a.pathwayId !== b.pathwayId) problems.push(`Misconnection ${a.id}/${b.id} crosses pathways`);
    if (findRuleForPair(exhibit, a.id, b.id) || findRuleForPair(exhibit, b.id, a.id)) {
      problems.push(`Misconnection ${a.id}/${b.id} is actually a valid rule`);
    }
    if (m.feedback.trim() === '') problems.push(`Misconnection ${a.id}/${b.id} has empty feedback`);
  }

  for (const p of exhibit.pathways) {
    if (!exhibit.rules.some((r) => r.pathwayId === p.id)) problems.push(`Pathway ${p.id} has no connection rules`);
  }

  return problems;
}
