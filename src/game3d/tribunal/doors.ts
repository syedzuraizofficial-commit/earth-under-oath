// The three sealed archive doors set into the wall. Each has its own emblem and a numeral (I, II, III) above it.
// Door I, the Core Vault, is the only one that is unsealed: its seals are gone and its emblem glows and pulses.
// Doors II and III are crossed with copper seal bars and have a dim emblem.

import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Scene } from '@babylonjs/core/scene';
import { box, copyOf, cylinder, hide, makeStatic } from './build';
import { DOORS, DOOR_HEIGHT, DOOR_RADIUS, DOOR_WIDTH, polar, type DoorDef, type DoorId } from './layout';
import type { TribunalMaterials } from './materials';

export interface DoorBuild {
  id: DoorId;
  /** The door slab: this is what the player looks at to inspect the door. */
  slab: Mesh;
}

export function buildDoors(scene: Scene, m: TribunalMaterials): DoorBuild[] {
  // Shared shapes (hidden originals; the doors use copies of them, which are drawn together).
  const post = hide(box(scene, 'doorPost', [0.55, DOOR_HEIGHT + 0.6, 0.7], m.copper));
  const lintel = hide(box(scene, 'doorLintel', [DOOR_WIDTH + 1.65, 0.6, 0.7], m.copper));
  const sealBar = hide(box(scene, 'doorSealBar', [DOOR_WIDTH + 0.3, 0.22, 0.12], m.copper));
  const seam = hide(box(scene, 'doorSeam', [0.08, DOOR_HEIGHT - 0.2, 0.05], m.doorGlow));
  const numeralDim = hide(box(scene, 'numeralDim', [0.2, 0.9, 0.1], m.copper));
  const numeralLit = hide(box(scene, 'numeralLit', [0.2, 0.9, 0.1], m.doorGlow));
  const discCopper = hide(cylinder(scene, 'emblemCopper', { diameter: 1, height: 0.06, tessellation: 28 }, m.copper));
  const discInk = hide(cylinder(scene, 'emblemInk', { diameter: 1, height: 0.06, tessellation: 28 }, m.inkVoid));
  const discGlow = hide(cylinder(scene, 'emblemGlow', { diameter: 1, height: 0.06, tessellation: 28 }, m.doorGlow));
  const discLight = hide(cylinder(scene, 'emblemLight', { diameter: 1, height: 0.06, tessellation: 28 }, m.parchmentGlow));
  const waveBar = hide(box(scene, 'emblemWave', [2.0, 0.14, 0.06], m.copper));

  const built: DoorBuild[] = [];
  for (const door of DOORS) built.push(buildDoor(scene, m, door, { post, lintel, sealBar, seam, numeralDim, numeralLit, discCopper, discInk, discGlow, discLight, waveBar }));

  for (const shared of [post, lintel, sealBar, seam, numeralDim, numeralLit, discCopper, discInk, discGlow, discLight, waveBar]) makeStatic(shared);
  return built;
}

interface Shapes {
  post: Mesh;
  lintel: Mesh;
  sealBar: Mesh;
  seam: Mesh;
  numeralDim: Mesh;
  numeralLit: Mesh;
  discCopper: Mesh;
  discInk: Mesh;
  discGlow: Mesh;
  discLight: Mesh;
  waveBar: Mesh;
}

function buildDoor(scene: Scene, m: TribunalMaterials, door: DoorDef, s: Shapes): DoorBuild {
  // Everything for one door is attached to one node. Local -z points towards the middle of the room.
  const node = new TransformNode(`door-${door.id}`, scene);
  const at = polar(door.azimuthDeg, DOOR_RADIUS);
  node.position.set(at.x, 0, at.z);
  node.rotation.y = (door.azimuthDeg * Math.PI) / 180;
  node.computeWorldMatrix(true);

  const slab = box(scene, `doorSlab-${door.id}`, [DOOR_WIDTH, DOOR_HEIGHT, 0.3], m.inkVoid, { y: DOOR_HEIGHT / 2, parent: node });
  makeStatic(slab);
  slab.isPickable = true;

  // frame
  makeStatic(copyOf(s.post, `postL-${door.id}`, { x: -(DOOR_WIDTH / 2 + 0.275), y: (DOOR_HEIGHT + 0.6) / 2, z: -0.1, parent: node }));
  makeStatic(copyOf(s.post, `postR-${door.id}`, { x: DOOR_WIDTH / 2 + 0.275, y: (DOOR_HEIGHT + 0.6) / 2, z: -0.1, parent: node }));
  makeStatic(copyOf(s.lintel, `lintel-${door.id}`, { y: DOOR_HEIGHT + 0.3, z: -0.1, parent: node }));

  // numeral plaque: I, II or III bars above the door (lit for the available door)
  const bars = door.numeral;
  for (let i = 0; i < bars; i++) {
    const x = (i - (bars - 1) / 2) * 0.5;
    makeStatic(copyOf(door.available ? s.numeralLit : s.numeralDim, `numeral${i}-${door.id}`, { x, y: DOOR_HEIGHT + 1.3, z: -0.1, parent: node }));
  }

  // emblem, in front of the slab
  const disc = (shape: Mesh, name: string, diameter: number, z: number, x = 0, y = DOOR_HEIGHT / 2 + 0.2) => {
    const d = copyOf(shape, `${name}-${door.id}`, { x, y, z, parent: node });
    d.rotation.x = Math.PI / 2; // turn the disc to face into the room
    d.scaling.set(diameter, 1, diameter);
    return makeStatic(d);
  };

  if (door.id === 'core-vault') {
    disc(s.discGlow, 'emblemA', 2.4, -0.2);
    disc(s.discInk, 'emblemB', 2.0, -0.23);
    disc(s.discGlow, 'emblemC', 1.6, -0.26);
    disc(s.discInk, 'emblemD', 1.2, -0.29);
    disc(s.discLight, 'emblemE', 0.7, -0.32);
    // the seals are gone: two glowing seams run down the edges of the door
    makeStatic(copyOf(s.seam, `seamL-${door.id}`, { x: -(DOOR_WIDTH / 2 - 0.12), y: DOOR_HEIGHT / 2, z: -0.18, parent: node }));
    makeStatic(copyOf(s.seam, `seamR-${door.id}`, { x: DOOR_WIDTH / 2 - 0.12, y: DOOR_HEIGHT / 2, z: -0.18, parent: node }));
  } else {
    if (door.id === 'first-breath') {
      disc(s.discCopper, 'emblemA', 1.0, -0.2);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        disc(s.discCopper, `emblemBubble${i}`, 0.42, -0.2, Math.sin(a) * 0.95, DOOR_HEIGHT / 2 + 0.2 + Math.cos(a) * 0.95);
      }
    } else {
      for (let i = 0; i < 3; i++) {
        makeStatic(copyOf(s.waveBar, `emblemWave${i}-${door.id}`, { x: (i % 2 === 0 ? -1 : 1) * 0.25, y: DOOR_HEIGHT / 2 + (i - 1) * 0.5, z: -0.2, parent: node }));
      }
    }
    // crossed with copper seal bars
    [1.1, 2.7, 4.3].forEach((y, i) => makeStatic(copyOf(s.sealBar, `seal${i}-${door.id}`, { y, z: -0.3, parent: node })));
  }

  return { id: door.id, slab };
}
