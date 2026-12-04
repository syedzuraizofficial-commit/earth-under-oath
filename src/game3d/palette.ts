// The six-colour palette of EARTH UNDER OATH. Every colour in the 3D game is one of these, or a darker/lighter/mixed shade of them.
// Change a colour here and the whole courtroom changes.

import type { Rgb } from './earthColor';

export const PALETTE = {
  midnightInk: '#0B0F19',
  agedCopper: '#B87333',
  copperPatina: '#2A7B6C',
  warmParchment: '#F4EEDC',
  earthBlue: '#1D3557',
  organicGreen: '#2D6A4F',
} as const;

export type PaletteName = keyof typeof PALETTE;

/** "#B87333" -> [0.72, 0.45, 0.2] (each channel from 0 to 1). */
export function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '');
  const value = parseInt(clean, 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

export function paletteRgb(name: PaletteName): Rgb {
  return hexToRgb(PALETTE[name]);
}

/** A colour part-way between two colours (t = 0 gives a, t = 1 gives b). */
export function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** The same colour brighter (k > 1) or darker (k < 1). */
export function scaleRgb(color: Rgb, k: number): Rgb {
  return [Math.min(1, color[0] * k), Math.min(1, color[1] * k), Math.min(1, color[2] * k)];
}
