// The HTML layer on top of the 3D canvas: crosshair, prompt, instructions, stats readout, benchmark report, and (for the
// courtroom) the title card, the Arbiter's dialogue box, the objective and the fade from black.
// Plain HTML (not Babylon GUI) keeps the 3D bundle smaller and the text readable and accessible.

import { el } from '../ui/dom';

export interface StartCard {
  title: string;
  subtitle: string;
  button: string;
  hint: string;
}

export interface DialogueBox {
  speaker: string;
  text: string;
  hint: string;
}

/** A longer note panel: evidence collected, or the Loom's answer to a connection. */
export interface LedgerBox {
  /** "success", "error" or "info". Only changes the colour. */
  tone: 'success' | 'error' | 'info';
  heading: string;
  text: string;
  extraLines: readonly string[];
}

export interface Overlay {
  canvas: HTMLCanvasElement;
  setLocked(locked: boolean): void;
  setPrompt(text: string | null): void;
  setMessage(text: string | null): void;
  setReadout(text: string): void;
  toggleReadout(): void;
  /** Show or hide the developer readout and its key hints together. */
  setDevVisible(visible: boolean): void;
  showReport(text: string | null): void;
  setBenchmarkNote(text: string | null): void;
  showStartCard(card: StartCard, onStart: () => void): void;
  hideStartCard(): void;
  setDialogue(box: DialogueBox | null): void;
  setLedger(box: LedgerBox | null): void;
  setObjective(text: string | null): void;
  /** 1 = black screen, 0 = clear. */
  setFade(amount: number): void;
}

export function createOverlay(container: HTMLElement, onExit: (() => void) | undefined): Overlay {
  const canvas = el('canvas', { className: 'g3d-canvas', attrs: { 'aria-label': '3D scene' } });
  const banner = el('p', { className: 'g3d-banner' });
  const hint = el('p', { className: 'g3d-hint', text: 'F3 stats · B benchmark (15 s) · L extra scene load' });
  const prompt = el('p', { className: 'g3d-prompt', attrs: { role: 'status', 'aria-live': 'polite' } });
  const message = el('p', { className: 'g3d-message', attrs: { role: 'status', 'aria-live': 'polite' } });
  const readout = el('pre', { className: 'g3d-readout' });
  const benchmarkNote = el('p', { className: 'g3d-benchmark-note' });
  const objective = el('p', { className: 'g3d-objective' });
  const report = el('textarea', { className: 'g3d-report', attrs: { readonly: '', rows: '14', 'aria-label': 'Benchmark report' } });
  const copyBtn = el('button', { className: 'btn small', text: 'Copy report', attrs: { type: 'button' } });
  const closeBtn = el('button', { className: 'btn small', text: 'Close', attrs: { type: 'button' } });
  const reportBox = el('div', { className: 'g3d-reportbox' }, [
    el('h2', { text: 'Benchmark result' }),
    report,
    el('div', { className: 'button-row left' }, [copyBtn, closeBtn]),
  ]);
  reportBox.hidden = true;
  prompt.hidden = true;
  message.hidden = true;
  benchmarkNote.hidden = true;
  objective.hidden = true;

  copyBtn.addEventListener('click', () => {
    report.select();
    void navigator.clipboard?.writeText(report.value).catch(() => undefined); // if copying is blocked, the text is still selected
  });
  closeBtn.addEventListener('click', () => { reportBox.hidden = true; });

  const back = el('button', { className: 'btn small', text: 'Back to Title', attrs: { type: 'button' } });
  back.addEventListener('click', () => onExit?.());

  // dialogue box (the Arbiter speaking)
  const speaker = el('p', { className: 'g3d-speaker' });
  const dialogueText = el('p', { className: 'g3d-dialogue-text' });
  const dialogueHint = el('p', { className: 'g3d-dialogue-hint' });
  const dialogue = el('div', { className: 'g3d-dialogue', attrs: { role: 'status', 'aria-live': 'polite' } }, [speaker, dialogueText, dialogueHint]);
  dialogue.hidden = true;

  // ledger: a longer note (evidence collected, or the Loom's answer)
  const ledger = el('div', { className: 'g3d-ledger', attrs: { role: 'status', 'aria-live': 'polite' } });
  ledger.hidden = true;
  function setLedger(box: LedgerBox | null): void {
    ledger.hidden = box === null;
    if (!box) return;
    ledger.setAttribute('data-tone', box.tone);
    ledger.replaceChildren(
      el('p', { className: 'g3d-ledger-heading', text: box.heading }),
      el('p', { className: 'g3d-ledger-text', text: box.text }),
      ...box.extraLines.map((line) => el('p', { className: 'g3d-ledger-extra', text: line })),
    );
  }

  // title card
  const fade = el('div', { className: 'g3d-fade', attrs: { 'aria-hidden': 'true' } });
  fade.style.opacity = '0';
  const cardTitle = el('h1', { className: 'g3d-card-title' });
  const cardSubtitle = el('p', { className: 'g3d-card-subtitle' });
  const cardButton = el('button', { className: 'btn primary g3d-card-button', attrs: { type: 'button' } });
  const cardHint = el('p', { className: 'g3d-card-hint' });
  const card = el('div', { className: 'g3d-startcard', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Start' } }, [cardTitle, cardSubtitle, cardButton, cardHint]);
  card.hidden = true;

  container.append(
    el('div', { className: 'game3d' }, [
      canvas,
      el('div', { className: 'g3d-crosshair', attrs: { 'aria-hidden': 'true' } }),
      fade,
      el('div', { className: 'g3d-topleft' }, [back, banner, hint]),
      objective,
      readout,
      benchmarkNote,
      prompt,
      message,
      ledger,
      dialogue,
      reportBox,
      card,
    ]),
  );

  const overlay: Overlay = {
    canvas,
    setLocked(locked) {
      banner.textContent = locked
        ? 'Esc releases the mouse. W A S D to move, E or click to interact.'
        : 'Click the picture to look around. Move: W A S D. Interact: E or click. Esc releases the mouse.';
    },
    setPrompt(text) {
      prompt.hidden = text === null;
      prompt.textContent = text ?? '';
    },
    setMessage(text) {
      if (message.textContent !== (text ?? '')) message.textContent = text ?? '';
      message.hidden = text === null;
    },
    setReadout(text) {
      readout.textContent = text;
    },
    toggleReadout() {
      const hide = !readout.hidden;
      readout.hidden = hide;
      hint.hidden = hide;
    },
    setDevVisible(visible) {
      readout.hidden = !visible;
      hint.hidden = !visible;
    },
    showReport(text) {
      reportBox.hidden = text === null;
      report.value = text ?? '';
    },
    setBenchmarkNote(text) {
      benchmarkNote.hidden = text === null;
      benchmarkNote.textContent = text ?? '';
    },
    showStartCard(content, onStart) {
      cardTitle.textContent = content.title;
      cardSubtitle.textContent = content.subtitle;
      cardButton.textContent = content.button;
      cardHint.textContent = content.hint;
      cardButton.onclick = () => onStart();
      card.hidden = false;
      cardButton.focus();
    },
    hideStartCard() {
      card.hidden = true;
    },
    setDialogue(box) {
      dialogue.hidden = box === null;
      if (!box) return;
      if (speaker.textContent !== box.speaker) speaker.textContent = box.speaker;
      if (dialogueText.textContent !== box.text) dialogueText.textContent = box.text; // only touch the page when the text changed
      if (dialogueHint.textContent !== box.hint) dialogueHint.textContent = box.hint;
    },
    setLedger,
    setObjective(text) {
      objective.hidden = text === null;
      if (text !== null && objective.textContent !== text) objective.textContent = text;
    },
    setFade(amount) {
      const value = String(Math.round(Math.max(0, Math.min(1, amount)) * 100) / 100);
      if (fade.style.opacity !== value) fade.style.opacity = value;
    },
  };
  overlay.setLocked(false);
  return overlay;
}
