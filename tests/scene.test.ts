// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { SceneManager, type Scene } from '../src/core/scene';
import { SaveStore } from '../src/core/save';
import { createTitleScene } from '../src/ui/title';
import { createGameScene } from '../src/ui/game';

let root: HTMLElement;
beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
  root = document.getElementById('app')!;
});

describe('SceneManager', () => {
  it('mounts, unmounts the old scene first, and tracks the current scene', () => {
    const log: string[] = [];
    const make = (name: string) => (): Scene => ({
      mount: () => { log.push(`mount ${name}`); },
      unmount: () => { log.push(`unmount ${name}`); },
    });
    const m = new SceneManager(root, new SaveStore(null));
    m.register('title', make('title'));
    m.register('game', make('game'));
    m.goTo('title');
    m.goTo('game');
    expect(log).toEqual(['mount title', 'unmount title', 'mount game']);
    expect(m.current()).toBe('game');
  });

  it('clears the page between scenes', () => {
    const m = new SceneManager(root, new SaveStore(null));
    m.register('title', () => ({ mount: (r) => { r.append(document.createElement('p')); }, unmount() {} }));
    m.goTo('title');
    m.goTo('title');
    expect(root.querySelectorAll('p').length).toBe(1);
  });

  it('throws a clear error for an unregistered scene', () => {
    const m = new SceneManager(root, new SaveStore(null));
    expect(() => m.goTo('game')).toThrow('Unknown scene: game');
  });
});

describe('title and placeholder scenes (smoke test)', () => {
  function setup(save = new SaveStore(null)) {
    const m = new SceneManager(root, save);
    m.register('title', createTitleScene);
    m.register('game', createGameScene);
    m.goTo('title');
    return { m, save };
  }

  it('shows the title, and Begin opens the game scene and records progress', () => {
    const { m, save } = setup();
    expect(root.querySelector('h1')?.textContent).toBe('Earth Under Oath');
    root.querySelector<HTMLButtonElement>('button.primary')!.click();
    expect(m.current()).toBe('game');
    expect(root.querySelector('h2')?.textContent).toBe('The Courtroom');
    expect(save.get().progress.hasStarted).toBe(true);
  });

  it('first visit shows only "Begin the Case"; with progress it shows only "Continue"', () => {
    const { m } = setup();
    const labels = () => [...root.querySelectorAll('button')].map((b) => b.textContent);
    expect(labels()).toEqual(['Begin the Case']);
    root.querySelector<HTMLButtonElement>('button.primary')!.click();
    root.querySelector<HTMLButtonElement>('button')!.click(); // Back to Title
    expect(m.current()).toBe('title');
    expect(labels()).toEqual(['Continue']);
    expect(labels().join(' ')).not.toMatch(/restart/i);
  });

  it('Continue opens the game scene without changing saved progress', () => {
    const save = new SaveStore(null);
    save.update((d) => { d.progress.hasStarted = true; });
    const { m } = setup(save);
    root.querySelector<HTMLButtonElement>('button')!.click();
    expect(m.current()).toBe('game');
    expect(save.get().progress.hasStarted).toBe(true);
  });

  it('warns when progress cannot be saved', () => {
    setup(new SaveStore(null));
    expect(root.querySelector('.notice')).not.toBeNull();
  });
});
