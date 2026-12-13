// @vitest-environment jsdom
// WebGL detection and the lazy-loaded 3D scene: what happens when 3D works, fails, or the player leaves early.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SaveStore } from '../src/core/save';
import { SceneManager } from '../src/core/scene';
import { checkWebGLSupport, type WebGLSupport } from '../src/game3d/support';
import type { Game3DHandle } from '../src/game3d/start';
import { createLoomScene } from '../src/ui/loom';
import { createSpike3DScene, type Game3DLoader, type Game3DModule } from '../src/ui/spike3d';
import { createTitleScene } from '../src/ui/title';

const fakeDocument = (getContext: (kind: string) => unknown) =>
  ({ createElement: () => ({ getContext }) }) as unknown as Document;

describe('checkWebGLSupport', () => {
  it('accepts WebGL 2, and falls back to WebGL 1', () => {
    expect(checkWebGLSupport(fakeDocument((k) => (k === 'webgl2' ? { getExtension: () => null } : null)))).toEqual({ ok: true, version: 2 });
    expect(checkWebGLSupport(fakeDocument((k) => (k === 'webgl' ? { getExtension: () => null } : null)))).toEqual({ ok: true, version: 1 });
  });

  it('gives a helpful reason when there is no WebGL', () => {
    const r = checkWebGLSupport(fakeDocument(() => null));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/graphics acceleration/i);
  });

  it('does not crash if the browser throws', () => {
    const r = checkWebGLSupport(fakeDocument(() => { throw new Error('blocked by policy'); }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain('blocked by policy');
  });

  it('frees the test context after checking', () => {
    const lose = vi.fn();
    checkWebGLSupport(fakeDocument(() => ({ getExtension: () => ({ loseContext: lose }) })));
    expect(lose).toHaveBeenCalledOnce();
  });
});

describe('the 3D test room scene', () => {
  let root: HTMLElement;
  let manager: SceneManager;
  const noGl = (): WebGLSupport => ({ ok: false, reason: 'No WebGL in this test.' });
  const hasGl = (): WebGLSupport => ({ ok: true, version: 2 });
  const labels = () => [...root.querySelectorAll('button')].map((b) => b.textContent);
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  function setup(loader: Game3DLoader, support: () => WebGLSupport) {
    document.body.innerHTML = '<div id="app"></div>';
    root = document.getElementById('app')!;
    manager = new SceneManager(root, new SaveStore(null));
    manager.register('title', createTitleScene);
    manager.register('loom', createLoomScene);
    manager.register('spike3d', (ctx) => createSpike3DScene(ctx, loader, support));
  }

  beforeEach(() => {
    window.location.hash = '';
  });

  it('shows a useful message and a way out when WebGL is unavailable, without loading the 3D engine', () => {
    const loader = vi.fn<Game3DLoader>();
    setup(loader, noGl);
    manager.goTo('spike3d');
    expect(root.textContent).toContain('The 3D room could not start');
    expect(root.textContent).toContain('No WebGL in this test.');
    expect(root.textContent).toMatch(/hardware \(graphics\) acceleration/);
    expect(labels()).toEqual(['Play the 2D Causality Loom', 'Back to Title']);
    expect(loader).not.toHaveBeenCalled();
  });

  it('the fallback offers the 2D game and the title screen', () => {
    setup(vi.fn<Game3DLoader>(), noGl);
    manager.goTo('spike3d');
    [...root.querySelectorAll('button')].find((b) => b.textContent === 'Play the 2D Causality Loom')!.click();
    expect(manager.current()).toBe('loom');
    expect(root.querySelector('h1')?.textContent).toContain('Conditions for Life');

    manager.goTo('spike3d');
    [...root.querySelectorAll('button')].find((b) => b.textContent === 'Back to Title')!.click();
    expect(manager.current()).toBe('title');
  });

  it('shows the fallback if the 3D engine fails to download', async () => {
    setup(() => Promise.reject(new Error('Failed to fetch dynamically imported module')), hasGl);
    manager.goTo('spike3d');
    expect(root.textContent).toContain('Loading the 3D engine');
    await flush();
    expect(root.textContent).toContain('The 3D engine could not start');
    expect(root.textContent).toContain('Failed to fetch dynamically imported module');
  });

  it('shows the fallback if the engine starts but throws (for example the graphics driver fails)', async () => {
    const module: Game3DModule = { startGame3D: () => { throw new Error('context creation failed'); } };
    setup(() => Promise.resolve(module), hasGl);
    manager.goTo('spike3d');
    await flush();
    expect(root.textContent).toContain('context creation failed');
    expect(labels()).toContain('Back to Title');
  });

  it('starts the engine in the scene container, and leaving disposes it exactly once', async () => {
    const dispose = vi.fn();
    const start = vi.fn<Game3DModule['startGame3D']>(() => ({ dispose }) as unknown as Game3DHandle);
    setup(() => Promise.resolve({ startGame3D: start }), hasGl);
    manager.goTo('spike3d');
    await flush();
    expect(start).toHaveBeenCalledOnce();
    expect(start.mock.calls[0]![0]).toBeInstanceOf(HTMLElement);
    manager.goTo('title');
    expect(dispose).toHaveBeenCalledOnce();
  });

  it('the in-room "Back to Title" action returns to the title screen', async () => {
    const start = vi.fn<Game3DModule['startGame3D']>(() => ({ dispose: vi.fn() }) as unknown as Game3DHandle);
    setup(() => Promise.resolve({ startGame3D: start }), hasGl);
    manager.goTo('spike3d');
    await flush();
    start.mock.calls[0]![1]!.onExit!();
    expect(manager.current()).toBe('title');
  });

  it('never starts the engine if the player leaves while it is still downloading', async () => {
    let finishLoading!: (m: Game3DModule) => void;
    const start = vi.fn<Game3DModule['startGame3D']>();
    setup(() => new Promise<Game3DModule>((resolve) => { finishLoading = resolve; }), hasGl);
    manager.goTo('spike3d');
    manager.goTo('title'); // player leaves immediately
    finishLoading({ startGame3D: start });
    await flush();
    expect(start).not.toHaveBeenCalled();
    expect(manager.current()).toBe('title');
  });

  it('the title screen and 2D game do not statically import the 3D engine', async () => {
    const titleSource = (await import('../src/ui/title.ts?raw')).default;
    const spikeSource = (await import('../src/ui/spike3d.ts?raw')).default;
    expect(titleSource).not.toMatch(/babylonjs|game3d/);
    // spike3d.ts may only import the tiny support check and TYPES from game3d; the engine itself is a dynamic import.
    expect(spikeSource).toMatch(/import\('\.\.\/game3d\/start'\)/);
    expect(spikeSource).not.toMatch(/^import (?!type)[^\n]*game3d\/(start|spikeWorld|player|interaction)/m);
    expect(spikeSource).not.toMatch(/babylonjs/);
  });
});
