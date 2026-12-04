// The heart of the room: a raised basalt platform, the Causality Loom table, and the Earth floating above it.

import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { CreateIcoSphere } from '@babylonjs/core/Meshes/Builders/icoSphereBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Scene } from '@babylonjs/core/scene';
import { earthColorWith } from '../earthColor';
import { mixRgb, scaleRgb } from '../palette';
import { box, copyOf, cylinder, hide, makeStatic } from './build';
import { EARTH_CENTER, EARTH_RADIUS, PLATFORM_HEIGHT, TABLE_RADIUS, TABLE_TOP_Y, polar } from './layout';
import { COLORS, type TribunalMaterials } from './materials';

export interface Centerpiece {
  earth: Mesh;
  loomTop: Mesh;
  /** Turn the Earth and its rings. dt is in seconds. */
  update(dt: number): void;
}

export function buildCenterpiece(scene: Scene, m: TribunalMaterials): Centerpiece {
  // ---- the raised platform: two steps and a copper rim ----
  makeStatic(cylinder(scene, 'platformLow', { diameter: 7.6, height: 0.28, tessellation: 48 }, m.basaltLight, { y: 0.14 }));
  makeStatic(cylinder(scene, 'platformHigh', { diameter: 6.7, height: PLATFORM_HEIGHT - 0.28, tessellation: 48 }, m.basalt, { y: 0.28 + (PLATFORM_HEIGHT - 0.28) / 2 }));
  makeStatic(cylinder(scene, 'platformRim', { diameter: 6.85, height: 0.05, tessellation: 48 }, m.copper, { y: PLATFORM_HEIGHT - 0.04 }));

  // ---- the Causality Loom table: a round table with inlaid rings and three sockets (one for each pathway of evidence) ----
  makeStatic(cylinder(scene, 'loomStem', { diameter: 1.0, height: TABLE_TOP_Y - PLATFORM_HEIGHT - 0.1, tessellation: 16 }, m.copper, { y: PLATFORM_HEIGHT + (TABLE_TOP_Y - PLATFORM_HEIGHT - 0.1) / 2 }));
  makeStatic(cylinder(scene, 'loomUnderside', { diameter: TABLE_RADIUS * 2 + 0.2, height: 0.12, tessellation: 48 }, m.copper, { y: TABLE_TOP_Y - 0.12 }));
  const loomTop = cylinder(scene, 'loomTop', { diameter: TABLE_RADIUS * 2, height: 0.14, tessellation: 48 }, m.inkVoid, { y: TABLE_TOP_Y - 0.07 });
  makeStatic(loomTop);
  loomTop.isPickable = true; // the player can look at it and press E
  const inlay = (name: string, diameter: number, material: Mesh['material'], y: number) =>
    makeStatic(cylinder(scene, name, { diameter, height: 0.02, tessellation: 48 }, material!, { y }));
  inlay('loomInlayA', 4.2, m.patinaGlow, TABLE_TOP_Y + 0.005);
  inlay('loomInlayB', 4.0, m.inkVoid, TABLE_TOP_Y + 0.011);
  inlay('loomInlayC', 2.5, m.copper, TABLE_TOP_Y + 0.017);
  inlay('loomInlayD', 2.3, m.inkVoid, TABLE_TOP_Y + 0.023);
  const socket = hide(cylinder(scene, 'loomSocket', { diameter: 0.55, height: 0.05, tessellation: 20 }, m.doorGlow));
  [0, 120, 240].forEach((azimuth, i) => {
    const p = polar(azimuth + 60, 1.7);
    makeStatic(copyOf(socket, `loomSocket${i}`, { x: p.x, y: TABLE_TOP_Y + 0.05, z: p.z }));
  });
  makeStatic(socket);
  makeStatic(box(scene, 'loomMarker', [0.08, 0.04, 0.5], m.copperGlow, { y: TABLE_TOP_Y + 0.03, z: -2.05 })); // a mark on the side facing the entrance

  // ---- the Earth: a low-poly sphere with palette colours, a faint atmosphere, and two slow rings ----
  const earth = CreateIcoSphere('earth', { radius: EARTH_RADIUS, subdivisions: 8, flat: true }, scene);
  earth.position.set(EARTH_CENTER.x, EARTH_CENTER.y, EARTH_CENTER.z);
  earth.material = m.earth;
  earth.isPickable = true;
  const positions = earth.getVerticesData(VertexBuffer.PositionKind);
  if (positions) {
    const colors: number[] = [];
    const palette = {
      ocean: scaleRgb(COLORS.blue, 2.0),
      land: scaleRgb(COLORS.green, 1.9),
      ice: mixRgb(COLORS.parchment, COLORS.blue, 0.1),
    };
    for (let i = 0; i < positions.length; i += 3) {
      const [r, g, b] = earthColorWith(positions[i] ?? 0, positions[i + 1] ?? 0, positions[i + 2] ?? 0, palette);
      colors.push(r, g, b, 1);
    }
    earth.setVerticesData(VertexBuffer.ColorKind, colors);
  }

  const halo = CreateSphere('earthHalo', { diameter: EARTH_RADIUS * 2 + 0.35, segments: 20 }, scene);
  halo.position.copyFrom(earth.position);
  halo.material = m.halo;
  makeStatic(halo);

  const ringPatina = CreateTorus('earthRingPatina', { diameter: EARTH_RADIUS * 2 + 1.2, thickness: 0.05, tessellation: 24 }, scene);
  ringPatina.position.copyFrom(earth.position);
  ringPatina.rotation.x = 0.45;
  ringPatina.material = m.patinaGlow;
  ringPatina.isPickable = false;
  const ringCopper = CreateTorus('earthRingCopper', { diameter: EARTH_RADIUS * 2 + 2.1, thickness: 0.04, tessellation: 24 }, scene);
  ringCopper.position.copyFrom(earth.position);
  ringCopper.rotation.z = 0.6;
  ringCopper.material = m.copperGlow;
  ringCopper.isPickable = false;

  return {
    earth,
    loomTop,
    update(dt: number): void {
      earth.rotation.y += dt * 0.1;
      ringPatina.rotation.y += dt * 0.22;
      ringCopper.rotation.x += dt * 0.15;
    },
  };
}
