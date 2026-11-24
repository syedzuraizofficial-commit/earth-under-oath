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

      // Simple, honest flow:
      //   first visit       -> "Begin the Case"
      //   progress exists   -> "Continue"
      // (A proper reset feature will be designed in a later task.)
      const buttons = el('div', { className: 'button-row' });
      const hasProgress = state.progress.hasStarted;
      const main = el('button', {
        className: 'btn primary',
        text: hasProgress ? 'Continue' : 'Begin the Case',
        attrs: { type: 'button' },
      });
      main.addEventListener('click', () => {
        if (!hasProgress) {
          ctx.save.update((d) => {
            d.progress.hasStarted = true;
          });
        }
        ctx.goTo('game');
      });
      buttons.append(main);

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

      const screen = el('main', { className: 'screen title' }, [buildStarfield(60), el('div', { className: 'panel' }, children)]);
      root.append(screen);
      // Put keyboard focus on the button so Enter/Space works immediately.
      main.focus();
    },
    unmount() {},
  };
}
