// The HTML layer on top of the 3D canvas: crosshair, prompt, instructions, stats readout, benchmark report.
// Plain HTML (not Babylon GUI) keeps the 3D bundle smaller and the text readable and accessible.

import { el } from '../ui/dom';

export interface Overlay {
  canvas: HTMLCanvasElement;
  setLocked(locked: boolean): void;
  setPrompt(text: string | null): void;
  setMessage(text: string | null): void;
  setReadout(text: string): void;
  toggleReadout(): void;
  showReport(text: string | null): void;
  setBenchmarkNote(text: string | null): void;
}

export function createOverlay(container: HTMLElement, onExit: (() => void) | undefined): Overlay {
  const canvas = el('canvas', { className: 'g3d-canvas', attrs: { 'aria-label': '3D test room' } });
  const banner = el('p', { className: 'g3d-banner' });
  const hint = el('p', { className: 'g3d-hint', text: 'F3 stats · B benchmark (15 s) · L extra scene load' });
  const prompt = el('p', { className: 'g3d-prompt', attrs: { role: 'status', 'aria-live': 'polite' } });
  const message = el('p', { className: 'g3d-message', attrs: { role: 'status', 'aria-live': 'polite' } });
  const readout = el('pre', { className: 'g3d-readout' });
  const benchmarkNote = el('p', { className: 'g3d-benchmark-note' });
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

  copyBtn.addEventListener('click', () => {
    report.select();
    void navigator.clipboard?.writeText(report.value).catch(() => undefined); // if copying is blocked, the text is still selected
  });
  closeBtn.addEventListener('click', () => { reportBox.hidden = true; });

  const back = el('button', { className: 'btn small', text: 'Back to Title', attrs: { type: 'button' } });
  back.addEventListener('click', () => onExit?.());

  container.append(
    el('div', { className: 'game3d' }, [
      canvas,
      el('div', { className: 'g3d-crosshair', attrs: { 'aria-hidden': 'true' } }),
      el('div', { className: 'g3d-topleft' }, [back, banner, hint]),
      readout,
      benchmarkNote,
      prompt,
      message,
      reportBox,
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
      message.hidden = text === null;
      message.textContent = text ?? '';
    },
    setReadout(text) {
      readout.textContent = text;
    },
    toggleReadout() {
      readout.hidden = !readout.hidden;
    },
    showReport(text) {
      reportBox.hidden = text === null;
      report.value = text ?? '';
    },
    setBenchmarkNote(text) {
      benchmarkNote.hidden = text === null;
      benchmarkNote.textContent = text ?? '';
    },
  };
  overlay.setLocked(false);
  return overlay;
}
