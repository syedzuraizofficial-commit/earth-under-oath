import type { Scene, SceneContext } from '../core/scene';
import { el } from './dom';

/** Placeholder for the courtroom + Causality Loom. Real gameplay arrives in later tasks. */
export function createGameScene(ctx: SceneContext): Scene {
  return {
    mount(root) {
      const heading = el('h2', { text: 'The Courtroom', attrs: { tabindex: '-1' } });
      const back = el('button', { className: 'btn', text: 'Back to Title', attrs: { type: 'button' } });
      back.addEventListener('click', () => ctx.goTo('title'));

      root.append(
        el('main', { className: 'screen game' }, [
          el('div', { className: 'panel' }, [
            el('p', { className: 'eyebrow', text: 'Placeholder scene' }),
            heading,
            el('p', {
              className: 'tagline',
              text: 'The Causality Loom will be built here in a later task. For now this proves scene switching works.',
            }),
            el('div', { className: 'button-row' }, [back]),
          ]),
        ]),
      );
      heading.focus();
    },
    unmount() {},
  };
}
