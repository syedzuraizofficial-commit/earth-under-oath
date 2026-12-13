// THE PLAYABLE WORLD: the courtroom, plus the two things the new gameplay needs in it.
//
// The courtroom itself (chamber, Earth, Arbiter, doors, the story) is unchanged and still built by tribunal/world.ts.
// This file composes it with:
//   - the Core Vault  (gameplay/vaultWorld.ts) — a second room in the same scene, switched off until Door I is used;
//   - the Loom table (gameplay/loomTable.ts)   — the four working controls and the evidence tokens.
//
// Nothing here contains rules or story: it only builds and animates. start.ts asks it to show a room, and the game
// session decides which room that should be.

import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine';
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import type { Scene } from '@babylonjs/core/scene';
import { exhibit1 } from '../../data/exhibit1';
import { constrainToLayout } from '../collision';
import type { PlayerPose, PositionConstraint } from '../movement';
import { COLLISION_LAYOUT, SPAWN } from '../tribunal/layout';
import type { InspectableId } from '../tribunal/state';
import { createTribunalWorld } from '../tribunal/world';
import { constrainInVault, VAULT_SPAWN } from './layout';
import { buildLoomTable, type LoomTableTarget } from './loomTable';
import type { Snapshot } from './session';
import { buildVaultRoom, type VaultInteractable } from './vaultWorld';

export type PlayZone = 'tribunal' | 'vault';

export interface PlayWorld {
  /** Still "tribunal" so the developer readout and benchmark report name the right world. */
  readonly kind: 'tribunal';
  scene: Scene;
  camera: FreeCamera;
  /** The courtroom's owner: where the player stands, and what they may inspect, before any memory is opened. */
  readonly startPose: PlayerPose;
  readonly constraint: PositionConstraint;
  interactables: Array<{ mesh: AbstractMesh; id: InspectableId }>;
  /** The four Loom controls (always in the courtroom). */
  loomTargets: LoomTableTarget[];
  /** The four Core Vault stations and the gate back (only pickable while the vault is switched on). */
  vaultTargets: VaultInteractable[];
  loadLevel(): number;
  setLoadLevel(level: number): void;
  setLightLevel(level: number): void;
  setArbiterSpeaking(on: boolean): void;
  /** Which room the player is in. */
  zone(): PlayZone;
  /** Switch rooms. The vault is enabled only while the player is inside it. */
  setZone(zone: PlayZone): void;
  startPoseFor(zone: PlayZone): PlayerPose;
  constraintFor(zone: PlayZone): PositionConstraint;
  /** Animate everything. `snapshot` is the game session's current state. dt is in seconds. */
  update(dt: number, snapshot: Snapshot): void;
  dispose(): void;
}

const COURTROOM: PositionConstraint = (x, z) => constrainToLayout(x, z, COLLISION_LAYOUT);

export function createPlayWorld(engine: AbstractEngine, initialLoadLevel = 0): PlayWorld {
  const tribunal = createTribunalWorld(engine, initialLoadLevel);
  const vault = buildVaultRoom(tribunal.scene, tribunal.materials);
  const loom = buildLoomTable(tribunal.scene, tribunal.materials, exhibit1);

  let zoneNow: PlayZone = 'tribunal';
  vault.setEnabled(false); // the memory does not exist until the player opens it

  const constraintFor = (zone: PlayZone): PositionConstraint => (zone === 'vault' ? constrainInVault : COURTROOM);

  return {
    kind: 'tribunal',
    scene: tribunal.scene,
    camera: tribunal.camera,
    startPose: SPAWN,
    // A function, not a fixed rule: it follows the player into the memory and back again.
    constraint: (x, z) => constraintFor(zoneNow)(x, z),
    interactables: tribunal.interactables,
    loomTargets: loom.targets,
    vaultTargets: vault.interactables,
    loadLevel: tribunal.loadLevel,
    setLoadLevel: tribunal.setLoadLevel,
    setLightLevel: tribunal.setLightLevel,
    setArbiterSpeaking: tribunal.setArbiterSpeaking,
    zone: () => zoneNow,
    setZone(zone: PlayZone): void {
      if (zone === zoneNow) return;
      zoneNow = zone;
      // Only one room is ever drawn, so the two together can never break the triangle or draw-call budget. The Loom
      // table stays with the courtroom, since that is where it stands.
      vault.setEnabled(zone === 'vault');
      tribunal.setRoomEnabled(zone === 'tribunal');
    },
    startPoseFor: (zone) => (zone === 'vault' ? VAULT_SPAWN : SPAWN),
    constraintFor,
    update(dt: number, snapshot: Snapshot): void {
      tribunal.update(dt);
      vault.update(dt, snapshot.vault);
      loom.update(snapshot.loom.collected, snapshot.loom.fromId, snapshot.loom.toId);
    },
    dispose(): void {
      vault.dispose();
      loom.dispose();
      tribunal.dispose();
    },
  };
}
