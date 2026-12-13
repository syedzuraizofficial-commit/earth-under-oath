import type { Scene, SceneContext } from '../core/scene';
import { el } from './dom';

/** Placeholder courtroom. For now it just leads to the first playable Loom (Exhibit I). */
export function createGameScene(ctx: SceneContext): Scene {
  return {
    mount(root) {
      const heading = el('h2', { text: 'The Courtroom', attrs: { tabindex: '-1' } });
      const back = el('button', { className: 'btn', text: 'Back to Title', attrs: { type: 'button' } });
      back.addEventListener('click', () => ctx.goTo('title'));
      const enter = el('button', { className: 'btn primary', text: 'Enter Exhibit I', attrs: { type: 'button' } });
      enter.addEventListener('click', () => ctx.goTo('loom'));

      root.append(
        el('main', { className: 'screen game' }, [
          el('div', { className: 'panel' }, [
            el('p', { className: 'eyebrow', text: 'Courtroom (placeholder)' }),
            heading,
            el('p', {
              className: 'tagline',
              text: 'The case is open. Enter Exhibit I to examine the evidence on the Causality Loom.',
            }),
            // "Back to Title" stays first in the page order; the Loom button comes after it.
            el('div', { className: 'button-row' }, [back, enter]),
          ]),
        ]),
      );
      heading.focus();
    },
    unmount() {},
  };
}
