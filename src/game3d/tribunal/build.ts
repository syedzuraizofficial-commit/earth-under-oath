// Small helpers for building the courtroom out of simple shapes.

import type { Material } from '@babylonjs/core/Materials/material';
import '@babylonjs/core/Meshes/instancedMesh'; // lets us make cheap "instances" (many copies drawn in one go)
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';

/** A mesh that never moves: not clickable, and Babylon is told it can skip re-calculating it. */
export function makeStatic<T extends AbstractMesh>(mesh: T): T {
  mesh.isPickable = false;
  mesh.freezeWorldMatrix();
  mesh.doNotSyncBoundingInfo = true;
  return mesh;
}

export interface Placement {
  x?: number;
  y?: number;
  z?: number;
  parent?: TransformNode;
}

function place<T extends AbstractMesh>(mesh: T, at: Placement): T {
  mesh.position.set(at.x ?? 0, at.y ?? 0, at.z ?? 0);
  if (at.parent) mesh.parent = at.parent;
  return mesh;
}

export function box(scene: Scene, name: string, size: [number, number, number], material: Material, at: Placement = {}): Mesh {
  const mesh = CreateBox(name, { width: size[0], height: size[1], depth: size[2] }, scene);
  mesh.material = material;
  return place(mesh, at);
}

/** A cylinder standing upright. Make it thin and wide for a disc, or tall and thin for a column. */
export function cylinder(
  scene: Scene,
  name: string,
  size: { diameter: number; height: number; tessellation?: number },
  material: Material,
  at: Placement = {},
): Mesh {
  const mesh = CreateCylinder(name, { diameter: size.diameter, height: size.height, tessellation: size.tessellation ?? 24 }, scene);
  mesh.material = material;
  return place(mesh, at);
}

/**
 * A copy of `source` placed somewhere else. Copies share the original's shape and material and are drawn in ONE call,
 * so a ring of 12 pillars costs about the same as 1 pillar. The original itself is hidden (only the copies are seen).
 */
export function hide(source: Mesh): Mesh {
  source.isVisible = false;
  source.isPickable = false;
  return source;
}

export function copyOf(source: Mesh, name: string, at: Placement = {}): AbstractMesh {
  const instance = source.createInstance(name);
  place(instance, at);
  return instance;
}

/** How many separate draw calls the scene needs at most. Copies of the same shape count once. */
export function countDrawBatches(scene: Scene): number {
  return scene.meshes.filter((m) => m.isEnabled() && !m.isAnInstance && (m.isVisible || m.hasInstances)).length;
}
