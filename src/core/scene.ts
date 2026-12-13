// Minimal scene manager.
//
// A "scene" is one full screen of the game (title, courtroom, ...).
// Only one scene is on screen at a time. Switching scenes:
//   1. unmount() the old scene so it can clean up,
//   2. empty the page area,
//   3. mount() the new scene.

import type { LoomProgress } from '../loom/types';
import { createProgress } from '../loom/progress';
import type { SaveStore } from './save';

export type SceneId = 'title' | 'game' | 'loom' | 'spike3d';

/**
 * Things remembered while the page stays open, shared between scenes.
 * (It is NOT saved to localStorage yet: a page refresh starts the Loom again.)
 */
export interface Session {
  loomProgress: LoomProgress;
}

export interface SceneContext {
  goTo(id: SceneId): void;
  save: SaveStore;
  session: Session;
}

export interface Scene {
  mount(root: HTMLElement): void;
  unmount(): void;
}

export type SceneFactory = (ctx: SceneContext) => Scene;

export class SceneManager {
  private factories = new Map<SceneId, SceneFactory>();
  private active: Scene | null = null;
  private activeId: SceneId | null = null;
  private readonly ctx: SceneContext;

  constructor(
    private readonly root: HTMLElement,
    save: SaveStore,
  ) {
    this.ctx = { goTo: (id) => this.goTo(id), save, session: { loomProgress: createProgress() } };
  }

  register(id: SceneId, factory: SceneFactory): void {
    this.factories.set(id, factory);
  }

  current(): SceneId | null {
    return this.activeId;
  }

  goTo(id: SceneId): void {
    const factory = this.factories.get(id);
    if (!factory) throw new Error(`Unknown scene: ${id}`);
    this.active?.unmount();
    this.root.replaceChildren();
    this.active = factory(this.ctx);
    this.activeId = id;
    this.active.mount(this.root);
  }
}
