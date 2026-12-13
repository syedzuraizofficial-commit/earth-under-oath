// THE LOOM TABLE AS A WORKING MACHINE (the 3D side of it).
//
// The rules of the machine live in loomRig.ts and session.ts. This file only puts the four controls and the twelve
// evidence tokens into the courtroom, so the player has something to walk up to, look at and press E on.
//
// Four controls, exactly the ones the session understands:
//   loom-from    the FROM socket        loom-to    the TO socket
//   loom-dial    the relationship dial  loom-lever the lever that tests the connection
//
// Nothing here decides whether a connection is right: pressing a control just calls the session.

import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import type { Scene } from '@babylonjs/core/scene';
import { box, copyOf, cylinder, makeStatic } from '../tribunal/build';
import type { TribunalMaterials } from '../tribunal/materials';
import { LOOM_DIAL, LOOM_FROM, LOOM_LEVER, LOOM_TO, TOKEN_Y, tokenPosition } from './layout';
import type { LoomControl } from './session';
import type { ExhibitDefinition } from '../../loom/types';

export interface LoomTableTarget {
  mesh: AbstractMesh;
  id: LoomControl;
}

export interface LoomTable {
  readonly targets: LoomTableTarget[];
  readonly meshes: readonly AbstractMesh[];
  /**
   * Show the evidence the player has collected as tokens on the table, and light up the socket and dial positions.
   * called once per frame with the session's snapshot.
   */
  update(collected: readonly string[], fromId: string | null, toId: string | null): void;
  dispose(): void;
}

/** Controls sit on the table's surface; this is how far above it their centre is, so they are not half-buried. */
const CONTROL_LIFT = 0.07;
const TOKEN_SCALE = 1;

export function buildLoomTable(scene: Scene, m: TribunalMaterials, exhibit: ExhibitDefinition): LoomTable {
  const meshesBefore = scene.meshes.length;

  // ---- the four controls, each a different simple shape so they can be told apart at a glance ----
  const plateFrom = box(scene, 'loomControl-from', [0.66, 0.1, 0.66], m.inkVoid, { x: LOOM_FROM.x, y: LOOM_FROM.y + CONTROL_LIFT, z: LOOM_FROM.z });
  const plateTo = box(scene, 'loomControl-to', [0.66, 0.1, 0.66], m.inkVoid, { x: LOOM_TO.x, y: LOOM_TO.y + CONTROL_LIFT, z: LOOM_TO.z });
  const needle = cylinder(scene, 'loomControl-dial', { diameter: 0.56, height: 0.1, tessellation: 16 }, m.copper, { x: LOOM_DIAL.x, y: LOOM_DIAL.y + CONTROL_LIFT, z: LOOM_DIAL.z });
  const handle = box(scene, 'loomControl-lever', [0.14, 0.42, 0.14], m.copper, { x: LOOM_LEVER.x, y: LOOM_LEVER.y + 0.24, z: LOOM_LEVER.z });
  const knob = CreateSphere('loomLeverKnob', { diameter: 0.2, segments: 6 }, scene);
  knob.position.set(LOOM_LEVER.x, LOOM_LEVER.y + 0.46, LOOM_LEVER.z);
  knob.material = m.patinaGlow;

  // Each control also has a small glowing marker so it can be found in the dim room.
  const markerFrom = box(scene, 'loomMarkerFrom', [0.5, 0.02, 0.5], m.patinaGlow, { x: LOOM_FROM.x, y: LOOM_FROM.y + 0.13, z: LOOM_FROM.z });
  const markerTo = box(scene, 'loomMarkerTo', [0.5, 0.02, 0.5], m.patinaGlow, { x: LOOM_TO.x, y: LOOM_TO.y + 0.13, z: LOOM_TO.z });

  for (const part of [plateFrom, plateTo, needle, handle, knob, markerFrom, markerTo]) makeStatic(part);
  plateFrom.isPickable = true; // the four controls must be pickable: they are what the player presses E on
  plateTo.isPickable = true;
  needle.isPickable = true;
  handle.isPickable = true;
  knob.isPickable = true;

  // ---- the twelve evidence tokens: one shared shape, drawn as cheap copies, hidden until collected ----
  const prototype = CreateSphere('loomToken', { diameter: 0.34 * TOKEN_SCALE, segments: 6 }, scene);
  prototype.material = m.parchmentGlow;
  prototype.isVisible = false;
  prototype.isPickable = false;
  const tokens = new Map<string, AbstractMesh>();
  for (const fragment of exhibit.fragments) {
    const at = tokenPosition(fragment.id);
    const token = copyOf(prototype, `loomToken-${fragment.id}`, { x: at.x, y: TOKEN_Y, z: at.z });
    token.isPickable = false;
    makeStatic(token);
    token.isVisible = false;
    tokens.set(fragment.id, token);
  }

  const meshes = scene.meshes.slice(meshesBefore);

  return {
    targets: [
      { mesh: plateFrom, id: 'loom-from' },
      { mesh: plateTo, id: 'loom-to' },
      { mesh: needle, id: 'loom-dial' },
      { mesh: handle, id: 'loom-lever' },
    ],
    meshes,
    update(collected: readonly string[], fromId: string | null, toId: string | null): void {
      const held = new Set(collected);
      for (const [id, token] of tokens) token.isVisible = held.has(id);
      // The chosen sockets glow brighter than the others, so the player can see what they have placed.
      plateFrom.material = fromId === null ? m.inkVoid : m.parchmentGlow;
      plateTo.material = toId === null ? m.inkVoid : m.parchmentGlow;
    },
    dispose(): void {
      for (const mesh of meshes) mesh.dispose();
    },
  };
}
