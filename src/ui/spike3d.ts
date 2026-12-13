// The "3D test room" scene (development preview, opened with #3d in the address).
//
// This file is small and loaded with the rest of the game. The big 3D engine is only downloaded when this scene
// opens (dynamic import), and only if the browser can run WebGL. If anything goes wrong the player sees a clear
// message and a way back, never a blank screen.

import type { Scene, SceneContext } from '../core/scene';
import { checkWebGLSupport, type WebGLSupport } from '../game3d/support';
import type { Game3DHandle, startGame3D } from '../game3d/start';
import { el } from './dom';

export interface Game3DModule {
  startGame3D: typeof startGame3D;
}
export type Game3DLoader = () => Promise<Game3DModule>;

const defaultLoader: Game3DLoader = () => import('../game3d/start');

/** "#3d" opens the courtroom (the real game); "#spike" opens the plain Task 4A test room used to compare benchmarks. */
function readWorld(): 'tribunal' | 'spike' {
  return window.location.hash === '#spike' ? 'spike' : 'tribunal';
}

function readLoadLevel(): number | undefined {
  const value = Number(new URLSearchParams(window.location.search).get('load'));
  return Number.isInteger(value) && value >= 0 && value <= 2 ? value : undefined;
}

export function createSpike3DScene(
  ctx: SceneContext,
  loader: Game3DLoader = defaultLoader,
  support: () => WebGLSupport = checkWebGLSupport,
): Scene {
  let handle: Game3DHandle | null = null;
  let cancelled = false;

  function leave(): void {
    history.replaceState(null, '', window.location.pathname + window.location.search); // remove #3d
    ctx.goTo('title');
  }

  function showFallback(container: HTMLElement, reason: string): void {
    const back = el('button', { className: 'btn', text: 'Back to Title', attrs: { type: 'button' } });
    back.addEventListener('click', leave);
    const play2d = el('button', { className: 'btn primary', text: 'Play the 2D Causality Loom', attrs: { type: 'button' } });
    play2d.addEventListener('click', () => {
      history.replaceState(null, '', window.location.pathname + window.location.search);
      ctx.goTo('loom');
    });
    container.replaceChildren(
      el('main', { className: 'screen' }, [
        el('div', { className: 'panel' }, [
          el('p', { className: 'eyebrow', text: '3D test room' }),
          el('h2', { text: 'The 3D room could not start', attrs: { tabindex: '-1' } }),
          el('p', { text: reason }),
          el('p', { className: 'note', text: 'Things to try: use a current version of Chrome, Edge or Firefox, turn on hardware (graphics) acceleration in the browser settings, and update the graphics driver. The 2D version of the game does not need 3D graphics.' }),
          el('div', { className: 'button-row' }, [play2d, back]),
        ]),
      ]),
    );
    container.querySelector('h2')?.focus();
  }

  return {
    mount(root) {
      const container = el('div', { className: 'spike3d' });
      root.append(container);

      const result = support();
      if (!result.ok) {
        showFallback(container, result.reason);
        return;
      }

      container.append(el('p', { className: 'g3d-loading', text: 'Loading the 3D engine…', attrs: { role: 'status' } }));
      loader()
        .then((module) => {
          if (cancelled) return; // the player left while the engine was downloading
          handle = module.startGame3D(container, { onExit: leave, loadLevel: readLoadLevel(), world: readWorld() });
        })
        .catch((error: unknown) => {
          if (cancelled) return;
          const detail = error instanceof Error ? error.message : String(error);
          showFallback(container, `The 3D engine could not start. ${detail}`);
        });
    },
    unmount() {
      cancelled = true;
      handle?.dispose();
      handle = null;
    },
  };
}
