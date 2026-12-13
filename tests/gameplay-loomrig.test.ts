import { describe, expect, it } from 'vitest';
import { exhibit1 } from '../src/data/exhibit1';
import { controlPrompt, createRig, cycleSocket, cycleVerb, madeConnections, pull, verbLabel, type LoomRigState } from '../src/game3d/gameplay/loomRig';

const A = ['outer-core', 'magnetic-field', 'solar-wind', 'atmospheric-erosion'];

/** Set the rig up by pressing the controls, the way a player would. */
function set(rig: LoomRigState, from: string, to: string, verb: string, collected = A): LoomRigState {
  let r = rig;
  const press = (socket: 'from' | 'to', target: string) => {
    for (let i = 0; i < 20 && (socket === 'from' ? r.ui.fromId : r.ui.toId) !== target; i++) r = cycleSocket(r, socket, collected);
  };
  press('from', from);
  press('to', to);
  for (let i = 0; i < 20 && r.ui.verb !== verb; i++) r = cycleVerb(r);
  return r;
}

describe('the Loom machine: sockets', () => {
  it('does nothing while the satchel is empty', () => {
    const rig = createRig();
    expect(cycleSocket(rig, 'from', [])).toBe(rig);
  });

  it('each press places the next collected piece of evidence, in exhibit order, then empties the socket', () => {
    let rig = createRig();
    const seen: (string | null)[] = [];
    for (let i = 0; i < 6; i++) {
      rig = cycleSocket(rig, 'from', ['solar-wind', 'outer-core']); // found in a different order
      seen.push(rig.ui.fromId);
    }
    expect(seen).toEqual(['outer-core', 'solar-wind', null, 'outer-core', 'solar-wind', null]);
  });

  it('the two sockets are independent, and only collected evidence can be placed', () => {
    let rig = cycleSocket(createRig(), 'from', A);
    rig = cycleSocket(rig, 'to', A);
    rig = cycleSocket(rig, 'to', A);
    expect([rig.ui.fromId, rig.ui.toId]).toEqual(['outer-core', 'magnetic-field']);
    for (let i = 0; i < 12; i++) {
      rig = cycleSocket(rig, 'to', ['outer-core']);
      expect(['outer-core', null]).toContain(rig.ui.toId);
    }
  });
});

describe('the Loom machine: dial and lever', () => {
  it('the dial steps through all eight relationship words in order and wraps round', () => {
    let rig = createRig();
    const labels: string[] = [];
    for (let i = 0; i < 9; i++) {
      rig = cycleVerb(rig);
      labels.push(verbLabel(rig.ui.verb));
    }
    expect(labels.slice(0, 8)).toEqual(exhibit1.verbs.map((v) => v.label));
    expect(labels[8]).toBe(exhibit1.verbs[0]!.label);
    expect(verbLabel(null)).toBe('not chosen');
  });

  it('pulling the lever too early says so, and changes nothing', () => {
    const rig = pull(cycleSocket(createRig(), 'from', A));
    expect(rig.ui.feedback?.heading).toBe('Not ready yet');
    expect(madeConnections(rig)).toEqual([]);
  });

  it('a correct connection is made with the existing validation, and the controls reset', () => {
    const rig = pull(set(createRig(), 'outer-core', 'magnetic-field', 'produces'));
    expect(rig.ui.feedback?.heading).toBe('Connection confirmed');
    expect(rig.ui.feedback?.text).toMatch(/geodynamo/);
    expect(madeConnections(rig)).toEqual(['core-produces-field']);
    expect([rig.ui.fromId, rig.ui.toId, rig.ui.verb]).toEqual([null, null, null]);
  });

  it('a wrong relationship word gets the rule’s own educational hint, and the controls stay as they were', () => {
    const rule = exhibit1.rules.find((r) => r.id === 'core-produces-field')!;
    const rig = pull(set(createRig(), 'outer-core', 'magnetic-field', 'reactsWith'));
    expect(rig.ui.feedback?.tone).toBe('error');
    expect(rig.ui.feedback?.text).toBe(rule.wrongVerbFeedback);
    expect(madeConnections(rig)).toEqual([]);
    expect([rig.ui.fromId, rig.ui.toId, rig.ui.verb]).toEqual(['outer-core', 'magnetic-field', 'reactsWith']);
  });

  it('a link that is not there gets its own specific explanation', () => {
    const rig = pull(set(createRig(), 'outer-core', 'atmospheric-erosion', 'helpsReduce'));
    expect(rig.ui.feedback?.heading).toBe('These fragments are not directly linked');
    expect(rig.ui.feedback?.text).toMatch(/through the magnetic field/);
  });

  it('the whole geophysical pathway can be woven, and finishes with a pathway-complete message', () => {
    let rig = createRig();
    for (const r of exhibit1.rules.filter((x) => x.pathwayId === 'geophysical')) rig = pull(set(rig, r.source, r.destination, r.verb));
    expect(madeConnections(rig)).toHaveLength(3);
    expect(rig.ui.feedback?.pathwayCompleted).toBe('geophysical');
    expect(rig.ui.feedback?.extraLines[0]).toContain('Pathway complete: Geophysical Defense');
  });
});

describe('prompts for the controls', () => {
  it('describe what each control is set to', () => {
    let rig = createRig();
    expect(controlPrompt(rig, 'from', [])).toMatch(/empty.*Collect evidence/);
    expect(controlPrompt(rig, 'from', A)).toBe('E · FROM socket: empty');
    rig = cycleSocket(rig, 'from', A);
    expect(controlPrompt(rig, 'from', A)).toBe('E · FROM socket: Liquid outer core');
    expect(controlPrompt(rig, 'to', A)).toBe('E · TO socket: empty');
    expect(controlPrompt(rig, 'dial', A)).toBe('E · Turn the dial. Relationship: not chosen');
    expect(controlPrompt(cycleVerb(rig), 'dial', A)).toBe('E · Turn the dial. Relationship: Produces');
    expect(controlPrompt(rig, 'lever', A)).toMatch(/Pull the lever/);
  });
});
