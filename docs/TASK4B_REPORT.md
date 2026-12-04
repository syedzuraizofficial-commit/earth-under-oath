# Task 4B report: the Tribunal of Measures

Written by Claude (AI). Every number says where it came from. **No real-hardware frame rate is reported: none has been measured on the new scene yet.**

## What the player gets
1. A title card ("Enter the Tribunal"). The click also captures the mouse, which browsers only allow after a click.
2. A skippable opening of **about 27 seconds** with no input (80 words, 26.0 s of dialogue plus a 1.4 s hand-over): the Arbiter summons Earth, states the charge,
   asks "why it should be preserved", and points to the Core Vault. The lights come up from darkness while the camera glides Earth, Arbiter, Core Vault door, spawn.
   **E / Space / click** continue, **Enter** skips, and it also plays itself through if nothing is pressed. Players who prefer less motion get no fade and a camera that jumps.
3. A first-person courtroom. The first objective is to walk to the Earth, then to examine the three doors, then to go to Door I.

## The courtroom
| Element | What it is |
| --- | --- |
| Chamber | A 28 m circular hall, 8 m walls and a tall dome (peak 19 m) with a monumental ceiling: an oculus ring, three great rings and twelve beams, plus 240 stars |
| Pillars | Twelve dark basalt columns with copper feet and capitals, standing between the doors |
| Earth | A 3 m low-poly Earth (palette ocean, land and ice) with a faint atmosphere and two slow rings, floating 5.2 m up over the platform |
| Platform and Loom table | A raised stepped platform with a round Causality Loom table on it: inlaid rings and three glowing sockets (one for each pathway of evidence). It can be inspected |
| The Arbiter | A colossal non-human instrument over the Earth: a slit-pupil eye, five gimbal rings, a ruler-like ring of tick marks and giant dividers pointing at the Earth. About 36 degrees across from the entrance |
| Doors | Three sealed archive doors with numerals I, II and III and their own emblems. Door I, the **Core Vault**, is unsealed: glowing, pulsing, with no seal bars. II and III are crossed with copper bars |
| Collision | Pure maths: a circular wall limit and round obstacles (the platform, twelve pillars). The player slides along them |
| Palette | Only the six approved colours and shades of them (a test checks all six are used) |

## Measured: size, scene counts, tests
(From a clean `npm ci`; Node v22.23.5; Babylon 9.35.0.)

| Item | Result |
| --- | --- |
| Title page and 2D game download | 3 files, 47.8 kB raw / 15.6 kB gzipped (unchanged). The 3D engine is never downloaded for them |
| Courtroom download, 3D part (real browser network log) | **1,265,869 B raw / 301,138 B gzipped** (Task 4A test room: 1,227,507 / 288,784). The courtroom adds only about 38 kB raw / 12 kB gzipped |
| Never downloaded | WebGPU (WGSL) shaders, all texture loaders, the post-process shader |
| Scene (static count) | 179 meshes, 12 materials, 30,558 triangles in the whole scene, **at most 57 draw batches** (pillars, beams and door parts are drawn as shared copies) |
| Worst view I sampled (counts by Babylon, valid on any computer) | **57 draw calls and 28,898 visible triangles** at the entrance. 19 draw calls and 6,606 triangles standing at a door |
| Extra load level 2 (stress, at your budget ceiling) | 51,262 triangles in total. 85 draw calls and 45,014 visible triangles at the entrance |
| Budgets | about 50,000 triangles and 100 draw calls: the real scene is at roughly 58% and 57% of them |
| Automated tests | 321 passing (194 earlier + 127 new), 0 TypeScript errors, build succeeds, 0 vulnerabilities |
| Lights and effects | 3 lights, no shadows, no post-processing, no particles, no physics. Static meshes are frozen |

## Performance: what is and is not known
- The student's own Intel HD Graphics 4600 passed the Task 4A scene (60 FPS, 69 draw calls, 36,964 visible triangles at level 2).
- The courtroom's counts are **below** that scene at level 2 (57 vs 69 draw calls, 28,898 vs 36,964 triangles). That is encouraging but is **not a measurement**.
- Frame rates from this computer's software renderer are meaningless for the target machine and are deliberately not reported.
- **The student should run the benchmark on the courtroom** (B key, level 0, then L twice and B again for level 2) and paste the reports into `docs/DEV_RECORD.md`.

## Performance techniques used
Shared materials (12), copies instead of separate meshes for repeated shapes, frozen static meshes and materials, glow materials that ignore lights,
no transparency except one faint Earth atmosphere, an invisible (never drawn) Arbiter target, a render size capped at 1280 x 720, and no real-time shadows.

## Verification
- **Tests that play the game:** the real runtime is driven by simulated keyboard, mouse and pointer lock using Babylon's headless engine. They cover the title card, the opening
  (typing, advance, skip, auto-play, reduced motion), movement and collision, inspection, Esc, developer tools, and clean shutdown. A further set checks the geometry
  (what is where, what can be reached, what blocks what).
- **Mutation check:** the courtroom was deliberately broken in 10 ways (walking during the opening, Enter not skipping, leaked listeners, no collision, Earth inspectable from anywhere,
  un-aimable Arbiter, inspection during the opening, the end-of-opening bug, a door in front of a pillar, the Arbiter hidden behind the Earth). Every break made tests fail.
  This found one real bug (the opening stayed in its "opening" phase for one frame after the last line, with nothing showing) and one test gap, both fixed.
- **Real browser (Chromium 153, headless, software rendering):** title card, mouse capture, the typewriter, E and Enter, auto-play to the end, walking, stopping at the platform edge,
  inspecting the Earth, the Arbiter and the Core Vault and Ocean's Secret doors, load levels, the benchmark and its report, and the WebGL-off fallback. No page errors.
  Screenshots are in `docs/screenshots/`.
- **Not checked:** frame rate on real hardware; the Esc key itself (the browser handles it; only the game's reaction was tested); Firefox, Safari, Edge; touch devices; screen readers;
  the First Breath door by walking up to it in a browser (its reach is tested with the real meshes in the headless tests).

## Known limitations
- The Core Vault door says it opens "in the next build". The vault, the puzzle, the other two memories, the final hearing and audio are not built yet.
- The Loom table can be inspected but has no mechanic yet.
- **All the wording is provisional** (written by Claude from the director's direction). It lives in `src/game3d/tribunal/text.ts`.
- Visual quality is procedural low-poly: flat shapes, a limited palette and strong lighting, with no image textures. It has been judged only from screenshots, not by a person in a real session.
- The scene id used for the 3D game is still called `spike3d` internally (a leftover name, to be tidied in a later task).
- Progress in the courtroom is not saved: leaving and returning starts the opening again.
- Mouse and keyboard only. Touch is not supported.
