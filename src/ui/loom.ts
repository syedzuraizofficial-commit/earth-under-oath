// The first playable Causality Loom screen (Exhibit I). Functional, not final art.
//
// How this file is organised:
//   1. build the page ONCE (pathways, evidence cards, relationship words, feedback area);
//   2. every click calls a function from src/loom/interaction.ts, which returns a new state;
//   3. refresh() then updates the text and buttons that depend on that state.
//
// This file contains NO science rules. It only shows what the data and validation logic provide.

import type { Scene, SceneContext } from '../core/scene';
import { exhibit1 } from '../data/exhibit1';
import {
  chooseVerb,
  clearSelection,
  createUiState,
  submitConnection,
  swapSelection,
  toggleInspect,
  toggleSelect,
  type LoomUiState,
} from '../loom/interaction';
import { getPathwayStatus, getThesisStatus } from '../loom/progress';
import type { EvidenceFragment, ExhibitDefinition, VerbId } from '../loom/types';
import { el } from './dom';

export function createLoomScene(ctx: SceneContext, exhibit: ExhibitDefinition = exhibit1): Scene {
  return {
    mount(root) {
      // Start from whatever the player already achieved in this visit.
      let state: LoomUiState = createUiState(ctx.session.loomProgress);

      const nameOf = (id: string | null): string =>
        id === null ? 'None selected' : (exhibit.fragments.find((f) => f.id === id)?.name ?? id);

      /** Apply a new state: remember progress for this visit, then redraw what changed. */
      const update = (next: LoomUiState, scrollTo?: HTMLElement): void => {
        state = next;
        ctx.session.loomProgress = state.progress;
        refresh();
        if (scrollTo) bringIntoView(scrollTo);
      };

      // ---- references to elements that refresh() updates --------------------------------------
      const cards = new Map<string, FragmentCard>();
      const pathwayViews = new Map<string, PathwayView>();

      // ---- evidence cards and pathway sections ------------------------------------------------
      const pathwaySections = exhibit.pathways.map((pathway) => {
        const list = el('ul', { className: 'fragments' });
        for (const fragment of exhibit.fragments.filter((f) => f.pathwayId === pathway.id)) {
          const card = buildFragmentCard(exhibit, fragment, {
            onInspect: () => update(toggleInspect(state, fragment.id)),
            onSelect: () => {
              const next = toggleSelect(state, fragment.id);
              update(next, next.fromId !== null && next.toId !== null ? connector : undefined);
            },
          });
          cards.set(fragment.id, card);
          list.append(card.root);
        }

        const status = el('p', { className: 'status' });
        const made = el('ul', { className: 'made' });
        pathwayViews.set(pathway.id, { status, made });

        const headingId = `pathway-${pathway.id}`;
        return el(
          'section',
          { className: 'card pathway', attrs: { 'aria-labelledby': headingId, 'data-pathway': pathway.id } },
          [
            el('h2', { text: pathway.title, attrs: { id: headingId } }),
            el('p', { text: pathway.summary }),
            el('p', { className: 'note', text: pathway.independenceNote }),
            status,
            list,
            el('h3', { text: 'Connections made' }),
            made,
          ],
        );
      });

      // ---- the connection builder -------------------------------------------------------------
      const fromText = el('strong');
      const toText = el('strong');
      const swapBtn = el('button', { className: 'btn small', text: 'Swap From and To', attrs: { type: 'button' } });
      const clearBtn = el('button', { className: 'btn small', text: 'Clear', attrs: { type: 'button' } });
      const submitBtn = el('button', {
        className: 'btn primary',
        text: 'Test connection',
        attrs: { type: 'button', 'data-action': 'submit' },
      });
      const feedbackBox = el('div', { className: 'feedback', attrs: { role: 'status', 'aria-live': 'polite' } });

      swapBtn.addEventListener('click', () => update(swapSelection(state)));
      clearBtn.addEventListener('click', () => update(clearSelection(state)));
      submitBtn.addEventListener('click', () => update(submitConnection(exhibit, state), feedbackBox));

      const radios = new Map<VerbId, HTMLInputElement>();
      const verbFieldset = el('fieldset', { className: 'verbs' }, [el('legend', { text: 'Relationship' })]);
      for (const verb of exhibit.verbs) {
        const input = el('input', { attrs: { type: 'radio', name: 'verb', value: verb.id } });
        input.addEventListener('change', () => update(chooseVerb(state, verb.id)));
        radios.set(verb.id, input);
        verbFieldset.append(el('label', { className: 'verb' }, [input, document.createTextNode(` ${verb.label}`)]));
      }

      const connector = el('section', { className: 'card connector', attrs: { 'aria-labelledby': 'connector-heading' } }, [
        el('h2', { text: 'Build a connection', attrs: { id: 'connector-heading' } }),
        el('p', {}, [document.createTextNode('From: '), fromText]),
        el('p', {}, [document.createTextNode('To: '), toText]),
        el('div', { className: 'button-row left' }, [swapBtn, clearBtn]),
        verbFieldset,
        submitBtn,
        feedbackBox,
      ]);

      // ---- the central case (thesis) ----------------------------------------------------------
      const thesisProgress = el('p');
      const thesisState = el('p', { className: 'thesis-state' });
      const thesisStatement = el('p', { className: 'thesis-statement' });
      const thesis = el('section', { className: 'card thesis', attrs: { 'aria-labelledby': 'thesis-heading' } }, [
        el('h2', { text: 'The central case', attrs: { id: 'thesis-heading' } }),
        el('p', { text: exhibit.thesis.question }),
        thesisProgress,
        thesisState,
        thesisStatement,
        el('p', { className: 'note', text: exhibit.thesis.convergenceNote }),
      ]);

      // ---- page frame -------------------------------------------------------------------------
      const heading = el('h1', { text: exhibit.title, attrs: { tabindex: '-1' } });
      const back = el('button', { className: 'btn small', text: 'Back to Courtroom', attrs: { type: 'button' } });
      back.addEventListener('click', () => ctx.goTo('game'));

      const page = el('main', { className: 'loom' }, [
        el('header', {}, [el('p', { className: 'eyebrow', text: 'Causality Loom' }), heading, back]),
        el('section', { className: 'card howto' }, [
          el('h2', { text: 'How to play' }),
          el('ol', {}, [
            el('li', { text: 'Inspect evidence cards to learn what each fragment is.' }),
            el('li', { text: 'Select a “From” fragment, then a “To” fragment.' }),
            el('li', { text: 'Choose the relationship word that fits the science.' }),
            el('li', { text: 'Test the connection and read the feedback. Complete all three pathways.' }),
          ]),
        ]),
        thesis,
        el('div', { className: 'loom-layout' }, [
          el('div', { className: 'loom-pathways' }, pathwaySections),
          el('aside', { className: 'loom-side' }, [connector]),
        ]),
      ]);

      // ---- refresh: update everything that depends on `state` ---------------------------------
      function refresh(): void {
        for (const [id, card] of cards) {
          const isFrom = state.fromId === id;
          const isTo = state.toId === id;
          const open = state.inspectedId === id;
          const name = nameOf(id);
          card.badge.textContent = isFrom ? 'From' : isTo ? 'To' : '';
          card.root.classList.toggle('is-selected', isFrom || isTo);
          card.selectBtn.textContent = isFrom || isTo ? 'Remove' : 'Select';
          card.selectBtn.setAttribute(
            'aria-label',
            isFrom ? `Remove ${name} (From)` : isTo ? `Remove ${name} (To)` : `Select ${name}`,
          );
          card.inspectBtn.setAttribute('aria-expanded', String(open));
          card.inspectBtn.textContent = open ? 'Hide details' : 'Inspect';
          card.details.hidden = !open;
        }

        for (const pathway of exhibit.pathways) {
          const status = getPathwayStatus(exhibit, state.progress, pathway.id);
          const view = pathwayViews.get(pathway.id);
          if (!view) continue;
          view.status.textContent = `Progress: ${status.connectionsMade} of ${status.connectionsRequired} connections${status.complete ? ' (pathway complete)' : ''}`;
          view.status.parentElement?.setAttribute('data-complete', String(status.complete));
          view.made.replaceChildren(
            ...(status.madeRuleIds.length === 0
              ? [el('li', { text: 'None yet.' })]
              : status.madeRuleIds.map((ruleId) =>
                  el('li', { text: exhibit.rules.find((r) => r.id === ruleId)?.statement ?? ruleId }),
                )),
          );
        }

        const thesisStatus = getThesisStatus(exhibit, state.progress);
        const total = exhibit.pathways.length;
        thesisProgress.textContent = `Pathways complete: ${thesisStatus.completePathways.length} of ${total}`;
        thesis.setAttribute('data-state', thesisStatus.state);
        if (thesisStatus.supported) {
          thesisState.textContent = 'Supported by converging evidence.';
        } else if (thesisStatus.completePathways.length === 0) {
          thesisState.textContent = 'Not yet supported. Complete all three independent pathways.';
        } else {
          const remaining = thesisStatus.incompletePathways
            .map((id) => exhibit.pathways.find((p) => p.id === id)?.title ?? id)
            .join(', ');
          thesisState.textContent = `Not yet supported. Still to complete: ${remaining}.`;
        }
        thesisStatement.textContent = thesisStatus.statement ?? '';
        thesisStatement.hidden = thesisStatus.statement === null;

        fromText.textContent = nameOf(state.fromId);
        toText.textContent = nameOf(state.toId);
        for (const [verbId, input] of radios) input.checked = state.verb === verbId;

        feedbackBox.replaceChildren();
        if (state.feedback) {
          feedbackBox.setAttribute('data-tone', state.feedback.tone);
          feedbackBox.append(
            el('strong', { text: state.feedback.heading }),
            el('p', { text: state.feedback.text }),
            ...state.feedback.extraLines.map((line) => el('p', { className: 'celebrate', text: line })),
          );
        } else {
          feedbackBox.removeAttribute('data-tone');
        }
      }

      refresh();
      root.append(page);
      heading.focus();
    },
    unmount() {},
  };
}

// ---- small helpers (below the main function so the main story reads first) -------------------

interface FragmentCard {
  root: HTMLElement;
  badge: HTMLElement;
  inspectBtn: HTMLButtonElement;
  selectBtn: HTMLButtonElement;
  details: HTMLElement;
}

interface PathwayView {
  status: HTMLElement;
  made: HTMLElement;
}

function buildFragmentCard(
  exhibit: ExhibitDefinition,
  fragment: EvidenceFragment,
  handlers: { onInspect: () => void; onSelect: () => void },
): FragmentCard {
  const badge = el('span', { className: 'badge' });
  const detailsId = `details-${fragment.id}`;
  const inspectBtn = el('button', {
    className: 'btn small',
    text: 'Inspect',
    attrs: { type: 'button', 'data-action': 'inspect', 'aria-expanded': 'false', 'aria-controls': detailsId },
  });
  const selectBtn = el('button', { className: 'btn small', text: 'Select', attrs: { type: 'button', 'data-action': 'select' } });
  inspectBtn.addEventListener('click', handlers.onInspect);
  selectBtn.addEventListener('click', handlers.onSelect);

  const source = exhibit.sources.find((s) => s.id === fragment.sourceId);
  const detailChildren: Node[] = [
    el('p', {}, [el('strong', { text: 'The science: ' }), document.createTextNode(fragment.scientificExplanation)]),
    el('p', {}, [el('strong', { text: 'In plain words: ' }), document.createTextNode(fragment.studentExplanation)]),
  ];
  if (fragment.caveat !== null) {
    detailChildren.push(el('p', {}, [el('strong', { text: 'Keep in mind: ' }), document.createTextNode(fragment.caveat)]));
  }
  if (source) {
    const link = el('a', {
      text: source.title,
      attrs: { href: source.url, target: '_blank', rel: 'noopener noreferrer' },
    });
    detailChildren.push(
      el('p', { className: 'note' }, [
        document.createTextNode('Source: '),
        link,
        document.createTextNode(` (${source.publisher}, opens in a new tab).${source.note ? ` ${source.note}` : ''}`),
      ]),
    );
  }
  const details = el('div', { className: 'details', attrs: { id: detailsId } }, detailChildren);
  details.hidden = true;

  const root = el('li', { className: 'fragment', attrs: { 'data-fragment': fragment.id } }, [
    el('div', { className: 'fragment-head' }, [el('strong', { text: fragment.name }), badge]),
    el('p', { text: fragment.shortDescription }),
    el('div', { className: 'button-row left' }, [inspectBtn, selectBtn]),
    details,
  ]);

  return { root, badge, inspectBtn, selectBtn, details };
}

/** On a narrow (one-column) screen, scroll the builder or feedback into view. Does nothing on desktop. */
function bringIntoView(target: HTMLElement): void {
  if (typeof target.scrollIntoView !== 'function') return;
  const isWide = typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 900px)').matches;
  if (!isWide) target.scrollIntoView({ block: 'nearest' });
}
