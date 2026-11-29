// "Look at it and press E". We shoot an invisible ray from the centre of the screen and see what it hits first.

import type { Camera } from '@babylonjs/core/Cameras/camera';
import '@babylonjs/core/Culling/ray'; // adds scene.pickWithRay (a side-effect import, needed because we import Babylon piece by piece)
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import type { Scene } from '@babylonjs/core/scene';

export const REACH = 2.5; // metres

export interface Interactable {
  id: string;
  /** Text shown on screen while the player looks at it, e.g. "Press E: activate the beacon". */
  prompt: string;
  /** Runs when the player activates it. May return a message to show. */
  activate(): string | void;
}

export class InteractionSystem {
  private readonly targets = new Map<AbstractMesh, Interactable>();
  private current: Interactable | null = null;

  register(mesh: AbstractMesh, interactable: Interactable): void {
    this.targets.set(mesh, interactable);
  }

  /** Call once per frame (after the camera has moved). Returns what the player is looking at, if anything in reach. */
  update(scene: Scene, camera: Camera): Interactable | null {
    const ray = camera.getForwardRay(REACH);
    const hit = scene.pickWithRay(ray, (mesh) => mesh.isPickable && mesh.isEnabled());
    this.current = hit?.hit && hit.pickedMesh ? (this.targets.get(hit.pickedMesh) ?? null) : null;
    return this.current;
  }

  target(): Interactable | null {
    return this.current;
  }

  /** Activate whatever is targeted. Returns the message, or null if nothing was targeted. */
  activate(): string | null {
    if (!this.current) return null;
    return this.current.activate() ?? '';
  }
}
