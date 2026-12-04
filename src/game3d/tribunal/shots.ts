// Camera shots for the opening. A "shot" is where the camera stands and where it looks.
// The camera glides from one shot to the next (no sudden jumps), at a speed that does not depend on the frame rate.

import { ARBITER_CENTER, DOORS, EARTH_CENTER, SPAWN, doorCenter, lookAt } from './layout';
import { EYE_HEIGHT } from '../movement';

export interface CameraShot {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

export type ShotFocus = 'establish' | 'earth' | 'arbiter' | 'coreDoor' | 'player';

function shot(x: number, y: number, z: number, target: { x: number; y: number; z: number }): CameraShot {
  return { x, y, z, ...lookAt({ x, y, z }, target) };
}

const CORE_DOOR = DOORS.find((d) => d.id === 'core-vault')!;
const doorTarget = doorCenter(CORE_DOOR);

export function shotFor(focus: ShotFocus): CameraShot {
  switch (focus) {
    case 'establish':
      return shot(0, 2.1, -12.6, EARTH_CENTER);
    case 'earth':
      return shot(0, 2.2, -8.2, EARTH_CENTER);
    case 'arbiter':
      return shot(0, 2.0, -5.0, ARBITER_CENTER);
    case 'coreDoor':
      return shot(-2.5, 1.9, -6.5, doorTarget);
    case 'player':
      return { x: SPAWN.x, y: EYE_HEIGHT, z: SPAWN.z, yaw: SPAWN.yaw, pitch: SPAWN.pitch };
  }
}

/** The shortest signed turn from angle a to angle b, in radians (between -pi and +pi). */
function angleDifference(a: number, b: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Move the camera part of the way to the target. `rate` is how quickly it settles (higher = faster). */
export function approachShot(current: CameraShot, target: CameraShot, dt: number, rate = 1.5): CameraShot {
  const k = 1 - Math.exp(-rate * Math.max(0, dt)); // 0 = stay, 1 = arrive; the same over time at any frame rate
  return {
    x: current.x + (target.x - current.x) * k,
    y: current.y + (target.y - current.y) * k,
    z: current.z + (target.z - current.z) * k,
    yaw: current.yaw + angleDifference(current.yaw, target.yaw) * k,
    pitch: current.pitch + (target.pitch - current.pitch) * k,
  };
}
