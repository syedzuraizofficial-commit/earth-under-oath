// Every material in the courtroom, made from the six-colour palette (plus darker, lighter and mixed shades of it).
// Materials are shared between many meshes: fewer materials means a faster game on older computers.

import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Scene } from '@babylonjs/core/scene';
import type { Rgb } from '../earthColor';
import { mixRgb, paletteRgb, scaleRgb } from '../palette';

export const COLORS = {
  ink: paletteRgb('midnightInk'),
  copper: paletteRgb('agedCopper'),
  patina: paletteRgb('copperPatina'),
  parchment: paletteRgb('warmParchment'),
  blue: paletteRgb('earthBlue'),
  green: paletteRgb('organicGreen'),
} as const;

export const toColor3 = (c: Rgb): Color3 => new Color3(c[0], c[1], c[2]);

interface MaterialOptions {
  diffuse?: Rgb;
  emissive?: Rgb;
  /** "Glow" materials ignore the lights and always show their emissive colour (cheap, and they look lit). */
  glow?: boolean;
  alpha?: number;
}

function make(scene: Scene, name: string, options: MaterialOptions): StandardMaterial {
  const material = new StandardMaterial(name, scene);
  material.diffuseColor = toColor3(options.diffuse ?? [0, 0, 0]);
  material.emissiveColor = toColor3(options.emissive ?? [0, 0, 0]);
  material.specularColor = Color3.Black(); // no shiny highlights: cheaper to draw
  material.disableLighting = options.glow ?? false;
  if (options.alpha !== undefined) material.alpha = options.alpha;
  return material;
}

export interface TribunalMaterials {
  basalt: StandardMaterial;
  basaltLight: StandardMaterial;
  inkVoid: StandardMaterial;
  copper: StandardMaterial;
  copperGlow: StandardMaterial;
  patina: StandardMaterial;
  patinaGlow: StandardMaterial;
  parchmentGlow: StandardMaterial;
  /** The Core Vault door glows and pulses: this one material changes every frame. */
  doorGlow: StandardMaterial;
  earth: StandardMaterial;
  halo: StandardMaterial;
  /** The Arbiter's eye brightens while it speaks: this one changes too. */
  arbiterEye: StandardMaterial;
  props: StandardMaterial;
}

export function createTribunalMaterials(scene: Scene): TribunalMaterials {
  const { ink, copper, patina, parchment, blue } = COLORS;
  const materials: TribunalMaterials = {
    basalt: make(scene, 'basalt', { diffuse: mixRgb(ink, parchment, 0.13) }),
    basaltLight: make(scene, 'basaltLight', { diffuse: mixRgb(ink, parchment, 0.22) }),
    inkVoid: make(scene, 'inkVoid', { diffuse: ink, emissive: scaleRgb(ink, 0.6) }),
    copper: make(scene, 'copper', { diffuse: copper, emissive: scaleRgb(copper, 0.18) }),
    copperGlow: make(scene, 'copperGlow', { emissive: copper, glow: true }),
    patina: make(scene, 'patina', { diffuse: patina, emissive: scaleRgb(patina, 0.25) }),
    patinaGlow: make(scene, 'patinaGlow', { emissive: patina, glow: true }),
    parchmentGlow: make(scene, 'parchmentGlow', { emissive: parchment, glow: true }),
    doorGlow: make(scene, 'doorGlow', { emissive: patina, glow: true }),
    earth: make(scene, 'earth', { diffuse: [1, 1, 1], emissive: scaleRgb(blue, 0.5) }),
    halo: make(scene, 'halo', { emissive: patina, glow: true, alpha: 0.14 }),
    arbiterEye: make(scene, 'arbiterEye', { emissive: parchment, glow: true }),
    props: make(scene, 'props', { diffuse: mixRgb(blue, parchment, 0.3), emissive: scaleRgb(blue, 0.5) }),
  };
  // Materials that never change are frozen: Babylon then skips re-checking them every frame.
  materials.parchmentGlow.backFaceCulling = false; // star quads and the like are visible from both sides
  for (const m of [materials.basalt, materials.basaltLight, materials.inkVoid, materials.copper, materials.copperGlow, materials.patina, materials.patinaGlow, materials.parchmentGlow, materials.earth, materials.halo, materials.props]) {
    m.freeze();
  }
  return materials;
}
