// Original procedural colours for the low-poly Earth (no image files). The same position always gives the same colour.

export type Rgb = [number, number, number];

const OCEAN: Rgb = [0.1, 0.32, 0.72];
const LAND: Rgb = [0.24, 0.58, 0.26];
const ICE: Rgb = [0.92, 0.95, 1.0];

export interface EarthColors {
  ocean: Rgb;
  land: Rgb;
  ice: Rgb;
}

/** Colour for a point on the sphere, using the given three colours. (x, y, z) is the direction from the centre. */
export function earthColorWith(x: number, y: number, z: number, colors: EarthColors): Rgb {
  const length = Math.hypot(x, y, z) || 1;
  const nx = x / length;
  const ny = y / length;
  const nz = z / length;
  if (Math.abs(ny) > 0.88) return colors.ice;
  const landValue = Math.sin(2.1 * nx + 1.3) * Math.cos(2.7 * ny - 0.4) + Math.sin(3.3 * nz + 0.7 * nx);
  return landValue > 0.45 ? colors.land : colors.ocean;
}

/** The original test-room colours. */
export function earthColorAt(x: number, y: number, z: number): Rgb {
  return earthColorWith(x, y, z, { ocean: OCEAN, land: LAND, ice: ICE });
}
