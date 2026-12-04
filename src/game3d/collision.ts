// Where the player is allowed to stand. Pure maths: the floor is a big circle with round obstacles
// (the Earth platform, the pillars). A player who walks into an obstacle slides around it.

export interface Circle {
  x: number;
  z: number;
  radius: number;
}

export interface CollisionLayout {
  /** The player cannot go further than this from the centre of the room. */
  walkRadius: number;
  obstacles: readonly Circle[];
}

export const PLAYER_RADIUS = 0.35; // metres: how "fat" the player is

/** Returns the closest allowed position to (x, z). */
export function constrainToLayout(
  x: number,
  z: number,
  layout: CollisionLayout,
  playerRadius: number = PLAYER_RADIUS,
): { x: number; z: number } {
  let px = x;
  let pz = z;
  // Pushing out of one obstacle can push us into another, so repeat a few times until nothing moves.
  for (let pass = 0; pass < 6; pass++) {
    let moved = false;

    const distance = Math.hypot(px, pz);
    const limit = layout.walkRadius;
    if (distance > limit) {
      px = (px / distance) * limit;
      pz = (pz / distance) * limit;
      moved = true;
    }

    for (const obstacle of layout.obstacles) {
      const dx = px - obstacle.x;
      const dz = pz - obstacle.z;
      const gap = Math.hypot(dx, dz);
      const minimum = obstacle.radius + playerRadius;
      if (gap < minimum) {
        if (gap === 0) {
          px = obstacle.x;
          pz = obstacle.z - minimum; // exactly on the centre: step out towards the south
        } else {
          px = obstacle.x + (dx / gap) * minimum;
          pz = obstacle.z + (dz / gap) * minimum;
        }
        moved = true;
      }
    }
    if (!moved) break;
  }
  return { x: px, z: pz };
}

/** True if (x, z) is somewhere the player may stand. */
export function isAllowed(x: number, z: number, layout: CollisionLayout, playerRadius: number = PLAYER_RADIUS): boolean {
  const p = constrainToLayout(x, z, layout, playerRadius);
  return Math.abs(p.x - x) < 1e-6 && Math.abs(p.z - z) < 1e-6;
}
