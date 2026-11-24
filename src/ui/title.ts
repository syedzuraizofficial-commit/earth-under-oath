import type { Scene, SceneContext } from '../core/scene';
import { el, svgEl } from './dom';

/** Same stars every time (simple repeatable pseudo-random numbers), so the sky never "jumps". */
function buildStarfield(count: number): SVGElement {
  const svg = svgEl('svg', {
    class: 'starfield',
    viewBox: '0 0 100 100',
    preserveAspectRatio: 'xMidYMid slice',
    'aria-hidden': 'true',
  });
  let seed = 42;
  const next = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  for (let i = 0; i < count; i++) {
    const star = svgEl('circle', {
      cx: (next() * 100).toFixed(2),
      cy: (next() * 100).toFixed(2),
      r: (0.12 + next() * 0.28).toFixed(2),
      class: i % 5 === 0 ? 'star twinkle' : 'star',
    });
    svg.append(star);
  }
  return svg;
}

export function createTitleScene(ctx: SceneContext): Scene {
  return {
    mount(root) {
      const state = ctx.save.get();

      const buttons = el('div', { className: 'button-row' });
      const begin = el('button', {
        className: 'btn primary',
        text: state.progress.hasStarted ? 'Restart the Case' : 'Begin the Case',
        attrs: { type: 'button' },
      });
      begin.addEventListener('click', () => {
        ctx.save.update((d) => {
          d.progress.hasStarted = true;
        });
        ctx.goTo('game');
      });
      buttons.append(begin);

      if (state.progress.hasStarted) {
        const cont = el('button', { className: 'btn', text: 'Continue', attrs: { type: 'button' } });
        cont.addEventListener('click', () => ctx.goTo('game'));
        buttons.prepend(cont);
      }

      const children: Node[] = [
        el('p', { className: 'eyebrow', text: 'A case before the cosmos' }),
        el('h1', { text: 'Earth Under Oath' }),
        el('p', { className: 'subtitle', text: 'The Case for a Living World' }),
        el('p', {
          className: 'tagline',
          text: 'The Universe measures everything. It has filed a case against Earth. You are the defender.',
        }),
        buttons,
      ];
      if (!ctx.save.isPersistent()) {
        children.push(
          el('p', {
            className: 'notice',
            text: 'Progress cannot be saved in this browser, so it will be lost when you close the page.',
            attrs: { role: 'status' },
          }),
        );
      }

      const main = el('main', { className: 'screen title' }, [buildStarfield(60), el('div', { className: 'panel' }, children)]);
      root.append(main);
      // Put keyboard focus on the first button so Enter/Space works immediately.
      buttons.querySelector('button')?.focus();
    },
    unmount() {},
  };
}
