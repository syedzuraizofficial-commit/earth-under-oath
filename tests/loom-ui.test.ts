// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { SceneManager } from '../src/core/scene';
import { SaveStore } from '../src/core/save';
import { exhibit1 } from '../src/data/exhibit1';
import { createGameScene } from '../src/ui/game';
import { createLoomScene } from '../src/ui/loom';
import { createTitleScene } from '../src/ui/title';
import type { VerbId } from '../src/loom/types';
import loomUiSource from '../src/ui/loom.ts?raw';
import interactionSource from '../src/loom/interaction.ts?raw';

let root: HTMLElement;
let manager: SceneManager;

beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
  root = document.getElementById('app')!;
  manager = new SceneManager(root, new SaveStore(null));
  manager.register('title', createTitleScene);
  manager.register('game', createGameScene);
  manager.register('loom', createLoomScene);
  manager.goTo('loom');
});

// ---- tiny helpers that act like a player --------------------------------------------------
const card = (id: string) => root.querySelector<HTMLElement>(`[data-fragment="${id}"]`)!;
const inspect = (id: string) => card(id).querySelector<HTMLButtonElement>('[data-action="inspect"]')!.click();
const select = (id: string) => card(id).querySelector<HTMLButtonElement>('[data-action="select"]')!.click();
const chooseVerb = (v: VerbId) => root.querySelector<HTMLInputElement>(`input[name="verb"][value="${v}"]`)!.click();
const submit = () => root.querySelector<HTMLButtonElement>('[data-action="submit"]')!.click();
const buttonByText = (text: string) => [...root.querySelectorAll('button')].find((b) => b.textContent === text)!;
const feedback = () => root.querySelector('.feedback')!;
const pathwayStatus = (id: string) => root.querySelector(`[data-pathway="${id}"] .status`)!.textContent;
const thesisSection = () => root.querySelector<HTMLElement>('.thesis')!;
const connect = (from: string, to: string, verb: VerbId) => {
  select(from);
  select(to);
  chooseVerb(verb);
  submit();
};
const completePathway = (pathwayId: string) => {
  for (const r of exhibit1.rules.filter((x) => x.pathwayId === pathwayId)) connect(r.source, r.destination, r.verb);
};

describe('what the player sees', () => {
  it('shows the three independent pathways with four evidence cards each', () => {
    expect([...root.querySelectorAll('.pathway')].map((s) => s.getAttribute('data-pathway'))).toEqual([
      'geophysical',
      'atmospheric',
      'oceanic',
    ]);
    for (const section of root.querySelectorAll('.pathway')) {
      expect(section.querySelectorAll('.fragment')).toHaveLength(4);
      expect(section.querySelector('.note')?.textContent).toMatch(/does not/);
    }
    expect(root.querySelectorAll('.fragment')).toHaveLength(12);
  });

  it('offers every relationship word as a labelled radio button', () => {
    const labels = [...root.querySelectorAll('.verb')].map((l) => l.textContent?.trim());
    expect(labels).toEqual(exhibit1.verbs.map((v) => v.label));
    expect(root.querySelectorAll('input[name="verb"]')).toHaveLength(8);
  });

  it('starts with no progress and the central case unsupported', () => {
    for (const p of exhibit1.pathways) expect(pathwayStatus(p.id)).toBe('Progress: 0 of 3 connections');
    expect(thesisSection().getAttribute('data-state')).toBe('unsupported');
    expect(thesisSection().textContent).toContain(exhibit1.thesis.question);
    expect(thesisSection().textContent).toContain('Pathways complete: 0 of 3');
    expect(root.querySelector<HTMLElement>('.thesis-statement')!.hidden).toBe(true);
  });
});

describe('inspecting evidence', () => {
  it('reveals science, plain-words text, caveat and source, then hides them again', () => {
    const details = card('magnetic-field').querySelector<HTMLElement>('.details')!;
    expect(details.hidden).toBe(true);
    inspect('magnetic-field');
    expect(details.hidden).toBe(false);
    expect(details.textContent).toContain('geodynamo');
    expect(details.textContent).toContain('In plain words');
    expect(details.textContent).toMatch(/not a perfect shield/i);
    expect(details.querySelector('a')?.getAttribute('href')).toContain('science.nasa.gov');
    expect(card('magnetic-field').querySelector('[data-action="inspect"]')!.getAttribute('aria-expanded')).toBe('true');
    inspect('magnetic-field');
    expect(details.hidden).toBe(true);
  });

  it('shows the debated-onset caveat and the archived-source note for oxygen-producing photosynthesis', () => {
    inspect('oxygenic-photosynthesis');
    const text = card('oxygenic-photosynthesis').querySelector('.details')!.textContent!;
    expect(text).toMatch(/remains debated/i);
    expect(text).toMatch(/Archived/);
  });

  it('keeps only one card open at a time', () => {
    inspect('outer-core');
    inspect('solar-wind');
    const open = [...root.querySelectorAll<HTMLElement>('.details')].filter((d) => !d.hidden);
    expect(open).toHaveLength(1);
    expect(open[0]!.id).toBe('details-solar-wind');
  });
});

describe('selecting and connecting', () => {
  it('marks the From and To cards and shows their names', () => {
    select('outer-core');
    select('magnetic-field');
    expect(card('outer-core').querySelector('.badge')!.textContent).toBe('From');
    expect(card('magnetic-field').querySelector('.badge')!.textContent).toBe('To');
    expect(root.querySelector('.connector')!.textContent).toContain('Liquid outer core');
    expect(card('outer-core').querySelector('[data-action="select"]')!.textContent).toBe('Remove');
  });

  it('asks the player to finish choosing before testing', () => {
    select('outer-core');
    submit();
    expect(feedback().textContent).toContain('Not ready yet');
    expect(pathwayStatus('geophysical')).toBe('Progress: 0 of 3 connections');
  });

  it('a correct connection shows the explanation, updates progress and lists the connection', () => {
    connect('outer-core', 'magnetic-field', 'produces');
    expect(feedback().getAttribute('data-tone')).toBe('success');
    expect(feedback().textContent).toContain('Connection confirmed');
    expect(feedback().textContent).toContain('geodynamo');
    expect(pathwayStatus('geophysical')).toBe('Progress: 1 of 3 connections');
    expect(pathwayStatus('atmospheric')).toBe('Progress: 0 of 3 connections');
    expect(pathwayStatus('oceanic')).toBe('Progress: 0 of 3 connections');
    expect(root.querySelector('[data-pathway="geophysical"] .made')!.textContent).toContain(
      'Earth’s liquid outer core produces Earth’s magnetic field.',
    );
    // The builder is reset, ready for the next connection.
    expect(root.querySelector('.connector')!.textContent).toContain('From: None selected');
    expect(root.querySelectorAll('input[name="verb"]:checked')).toHaveLength(0);
  });

  it('a wrong relationship word shows educational feedback and keeps the selection for another try', () => {
    connect('outer-core', 'magnetic-field', 'reactsWith');
    expect(feedback().getAttribute('data-tone')).toBe('error');
    expect(feedback().textContent).toContain('Right fragments, wrong relationship');
    expect(feedback().textContent).toContain('constantly moving, electrically conducting metal');
    expect(pathwayStatus('geophysical')).toBe('Progress: 0 of 3 connections');
    expect(card('outer-core').querySelector('.badge')!.textContent).toBe('From');

    chooseVerb('produces');
    submit();
    expect(feedback().textContent).toContain('Connection confirmed');
    expect(pathwayStatus('geophysical')).toBe('Progress: 1 of 3 connections');
  });

  it('the swap button fixes a wrong direction', () => {
    connect('magnetic-field', 'outer-core', 'produces');
    expect(feedback().textContent).toContain('Right fragments, wrong direction');
    buttonByText('Swap From and To').click();
    submit();
    expect(feedback().textContent).toContain('Connection confirmed');
  });

  it('the clear button empties the builder and the message', () => {
    connect('outer-core', 'solar-wind', 'produces');
    expect(feedback().textContent).not.toBe('');
    buttonByText('Clear').click();
    expect(feedback().textContent).toBe('');
    expect(root.querySelector('.connector')!.textContent).toContain('To: None selected');
  });

  it('keeps focus on the clicked button when the screen updates', () => {
    const btn = card('outer-core').querySelector<HTMLButtonElement>('[data-action="select"]')!;
    btn.focus();
    btn.click();
    expect(document.activeElement).toBe(btn);
  });
});

describe('the pathways stay independent', () => {
  it('rejects cross-pathway connections with every verb and changes no progress', () => {
    for (const verb of exhibit1.verbs.map((v) => v.id)) {
      buttonByText('Clear').click();
      connect('magnetic-field', 'biological-oxygen', verb);
      expect(feedback().textContent).toContain('Different pathways');
      expect(feedback().textContent).toMatch(/separate lines of evidence/);
    }
    connect('great-oxidation', 'deep-ocean-storage', 'produces');
    expect(feedback().textContent).toContain('Different pathways');
    for (const p of exhibit1.pathways) expect(pathwayStatus(p.id)).toBe('Progress: 0 of 3 connections');
  });

  it('completing one pathway completes only that pathway', () => {
    completePathway('atmospheric');
    expect(pathwayStatus('atmospheric')).toBe('Progress: 3 of 3 connections (pathway complete)');
    expect(root.querySelector('[data-pathway="atmospheric"]')!.getAttribute('data-complete')).toBe('true');
    expect(pathwayStatus('geophysical')).toBe('Progress: 0 of 3 connections');
    expect(pathwayStatus('oceanic')).toBe('Progress: 0 of 3 connections');
    expect(feedback().textContent).toContain('Pathway complete: Atmospheric Transformation');
  });
});

describe('the central case', () => {
  it('is not supported after one or two pathways, and names what is still missing', () => {
    completePathway('geophysical');
    expect(thesisSection().getAttribute('data-state')).toBe('partial');
    expect(thesisSection().textContent).toContain('Pathways complete: 1 of 3');
    expect(thesisSection().textContent).toContain('Atmospheric Transformation');
    completePathway('oceanic');
    expect(thesisSection().getAttribute('data-state')).toBe('partial');
    expect(thesisSection().textContent).toContain('Pathways complete: 2 of 3');
    expect(thesisSection().textContent).toContain('Not yet supported');
    expect(root.querySelector<HTMLElement>('.thesis-statement')!.hidden).toBe(true);
    expect(thesisSection().textContent).not.toContain('Supported by converging evidence');
  });

  it('becomes supported only after all three pathways, and keeps the convergence note', () => {
    completePathway('geophysical');
    completePathway('atmospheric');
    completePathway('oceanic');
    expect(thesisSection().getAttribute('data-state')).toBe('supported');
    expect(thesisSection().textContent).toContain('Pathways complete: 3 of 3');
    expect(thesisSection().textContent).toContain('Supported by converging evidence');
    const statement = root.querySelector<HTMLElement>('.thesis-statement')!;
    expect(statement.hidden).toBe(false);
    expect(statement.textContent).toBe(exhibit1.thesis.supportedStatement);
    expect(thesisSection().textContent).toMatch(/convergence of evidence, not a chain of cause and effect/);
    expect(feedback().textContent).toContain('central question is now supported');
  });
});

describe('moving between screens', () => {
  it('is reachable from the courtroom, and Back returns to it', () => {
    manager.goTo('game');
    buttonByText('Enter Exhibit I').click();
    expect(manager.current()).toBe('loom');
    expect(root.querySelector('h1')!.textContent).toBe(exhibit1.title);
    buttonByText('Back to Courtroom').click();
    expect(manager.current()).toBe('game');
  });

  it('remembers progress when the player leaves and comes back during the same visit', () => {
    connect('outer-core', 'magnetic-field', 'produces');
    buttonByText('Back to Courtroom').click();
    buttonByText('Enter Exhibit I').click();
    expect(pathwayStatus('geophysical')).toBe('Progress: 1 of 3 connections');
    expect(root.querySelector('[data-pathway="geophysical"] .made')!.textContent).toContain('produces');
  });
});

describe('code guards', () => {
  it('the screen code contains no science content: no fragment ids, rule ids or verb ids', () => {
    const ids = [
      ...exhibit1.fragments.map((f) => f.id),
      ...exhibit1.rules.map((r) => r.id),
      ...exhibit1.verbs.map((v) => v.id),
    ];
    for (const id of ids) {
      expect(loomUiSource, `ui/loom.ts mentions ${id}`).not.toContain(`'${id}'`);
      expect(interactionSource, `interaction.ts mentions ${id}`).not.toContain(`'${id}'`);
    }
  });
});
