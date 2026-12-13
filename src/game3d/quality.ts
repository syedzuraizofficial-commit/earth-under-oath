// Graphics presets. For now there is only the "low" preset: the goal is a 1280 x 720 picture.

export interface QualityPreset {
  name: string;
  maxWidth: number;
  maxHeight: number;
}

export const LOW_PRESET: QualityPreset = { name: 'low', maxWidth: 1280, maxHeight: 720 };

/**
 * Babylon's "hardware scaling level": 1 = one rendered pixel per screen pixel, 2 = half the width and height.
 * On a big screen we render fewer pixels and let the browser stretch the picture: much cheaper for weak graphics cards.
 * We never render MORE than one pixel per screen pixel (level never goes below 1).
 */
export function renderScaleForTarget(cssWidth: number, cssHeight: number, preset: QualityPreset = LOW_PRESET): number {
  if (!(cssWidth > 0) || !(cssHeight > 0)) return 1;
  return Math.max(1, cssWidth / preset.maxWidth, cssHeight / preset.maxHeight);
}
