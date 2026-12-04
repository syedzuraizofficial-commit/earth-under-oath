// First-person movement maths. Pure functions: no Babylon, no screen, easy to test.
//
// Coordinates: x is right, z is forward (when yaw = 0), y is up (not stored: the player walks on a flat floor).
//   yaw   = turning left/right (0 = facing +z, positive = turning right)
//   pitch = looking up/down   (positive = looking down)

export const EYE_HEIGHT = 1.6; // metres above the floor
export const WALK_SPEED = 3.2; // metres per second
export const LOOK_SENSITIVITY = 0.0022; // radians per pixel of mouse movement
export const MAX_PITCH = (85 * Math.PI) / 180; // cannot look past almost straight up/down

export interface PlayerPose {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
}

/** Keyboard input as numbers: forward is +1 (W), -1 (S); strafe is +1 (D), -1 (A). */
export interface MoveInput {
  forward: number;
  strafe: number;
}

/** The walkable floor is a ring: not closer than innerRadius (the Earth dais) and not further than outerRadius (the wall). */
export interface RoomBounds {
  innerRadius: number;
  outerRadius: number;
}

/** Any function that turns a wanted position into an allowed position (see collision.ts). */
export type PositionConstraint = (x: number, z: number) => { x: number; z: number };

export function keepInBounds(x: number, z: number, bounds: RoomBounds): { x: number; z: number } {
  const distance = Math.hypot(x, z);
  if (distance > bounds.outerRadius) {
    const k = bounds.outerRadius / distance;
    return { x: x * k, z: z * k };
  }
  if (distance < bounds.innerRadius) {
    if (distance === 0) return { x: 0, z: -bounds.innerRadius };
    const k = bounds.innerRadius / distance;
    return { x: x * k, z: z * k };
  }
  return { x, z };
}

/** Turn the view by a mouse movement (dx, dy in pixels). */
export function applyLook(pose: PlayerPose, dx: number, dy: number, sensitivity: number = LOOK_SENSITIVITY): PlayerPose {
  const fullTurn = Math.PI * 2;
  return {
    ...pose,
    yaw: (pose.yaw + dx * sensitivity) % fullTurn,
    pitch: Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pose.pitch + dy * sensitivity)),
  };
}

/** Move for `dt` seconds. Walking diagonally is not faster than walking straight. */
export function stepPlayer(
  pose: PlayerPose,
  input: MoveInput,
  dt: number,
  bounds: RoomBounds | PositionConstraint,
  speed: number = WALK_SPEED,
): PlayerPose {
  const constrain: PositionConstraint = typeof bounds === 'function' ? bounds : (x, z) => keepInBounds(x, z, bounds);
  let forward = input.forward;
  let strafe = input.strafe;
  const length = Math.hypot(forward, strafe);
  if (length === 0 || dt <= 0) return pose;
  if (length > 1) {
    forward /= length;
    strafe /= length;
  }
  const sin = Math.sin(pose.yaw);
  const cos = Math.cos(pose.yaw);
  const distance = speed * dt;
  const moved = constrain(
    pose.x + (sin * forward + cos * strafe) * distance,
    pose.z + (cos * forward - sin * strafe) * distance,
  );
  return { ...pose, x: moved.x, z: moved.z };
}
