# Task 4A report: Babylon.js technical spike

Written by Claude (AI). All numbers below were measured, and each says where it came from.
**No real-hardware frame rate is reported, because none was measured. See "Performance".**

## Versions
- `@babylonjs/core` **9.35.0**, pinned exactly (published 2026-11-06, Apache-2.0). It is the only runtime dependency.
- Confirmed at run time: the on-screen readout and the console both print "Babylon.js v9.35.0 - WebGL2".
- TypeScript 7.0.2 compiles the project against Babylon's type declarations with zero errors. Vite 8.3.8 builds it. Node v22.23.5.
- `npm audit --omit=dev`: 0 vulnerabilities.
- Not added: loaders, GUI, inspector, physics, Three.js. No Babylon package-root imports (a search of `src` confirms it).

## Bundle size (production build)
**A normal visitor (title screen and the 2D game) downloads 3 files** and never the 3D engine:

| File | Raw | Gzip |
| --- | ---: | ---: |
| index.html | 0.66 kB | 0.4 kB |
| index-*.css | 5.97 kB | 2.03 kB |
| index-*.js (the game) | 39.7 kB | 13.1 kB |

(Task 3's game script was 35.4 kB. The 3D entry code, WebGL check and `#3d` route add about 4.3 kB.)

**Opening the 3D room downloads 11 more files**, measured with a real browser's network log:

| File | Raw | Gzip |
| --- | ---: | ---: |
| start (our 3D code + Babylon core) | 972,346 | 229,569 |
| default.fragment (WebGL shader) | 112,546 | 22,602 |
| math.color.pure | 77,334 | 17,990 |
| default.vertex (WebGL shader) | 29,871 | 5,969 |
| guid | 18,498 | 6,387 |
| helperFunctions | 6,929 | 2,294 |
| typeStore | 4,876 | 1,796 |
| logDepthDeclaration | 2,160 | 849 |
| logger | 1,881 | 826 |
| math.scalar.functions | 597 | 326 |
| shaderStore | 469 | 176 |
| **3D total** | **1,227,507 (about 1.23 MB)** | **288,784 (about 289 kB)** |

**Tree-shaking was checked, not assumed:**
- Importing from the package root instead (a throwaway copy in `/tmp`, not the project) gives a 3D chunk of
  **6,292,465 bytes raw / 1,384,208 gzip**. Our per-file imports give 972,346 / 229,569: about **6.5 times smaller**.
- The 3D chunk holds 214 modules. The biggest are the core classes we need: mesh, scene, StandardMaterial, vector maths, the WebGL engine.
- Build output also contains chunks that were **never downloaded** in the browser: the WebGPU (WGSL) shaders (about 171 kB raw),
  the texture loaders (env, basis, ktx, exr, dds, tga, ies, hdr) and the post-process shader. They exist as separate lazy files, so they cost nothing at run time.
- Vite warns that one chunk is over 500 kB. That warning is expected and is left visible rather than hidden.
- Possible later savings (not done, not needed yet): a hand-written lightweight shader instead of StandardMaterial's large default shader (about 140 kB raw).

## Performance
**Reference target:** older integrated-graphics computer, 1280 x 720, Low preset, sustained 30 FPS,
about 50,000 visible triangles and about 100 draw calls at most.

**What was measured here (valid on any computer, because they are counts, not speeds):**

| Scene | Meshes | Materials | Triangles in the scene | Draw calls and visible triangles in the worst view I looked at |
| --- | ---: | ---: | ---: | --- |
| Level 0 (the room) | 19 | 6 | 7,092 | 19 draw calls, 7,092 triangles |
| Level 1 (extra load) | 59 | 7 | 30,132 | 47 draw calls, 24,292 triangles |
| Level 2 (full budget test) | 99 | 7 | 53,172 | 74 draw calls, 39,844 triangles |

- Level 2 deliberately sits at the budget ceiling (53,172 triangles in the whole scene and 99 meshes, so no view can exceed these).
- "Visible triangles" is conservative: from the start position the room counts as fully visible, because the wall, floor and ceiling are single large meshes
  and the tall pillars have large bounding spheres. Frustum culling does work: facing the wall only 5 of 19 meshes are active.
- Shared materials, no shadows, no post-processing, no particles, no physics. Only 4 meshes animate (Earth, 2 rings, beacon).
- Render size: a 1920 x 1080 window renders at 1280 x 720 (scale 1.50). A 1280 x 720 window renders at full size.

**What could NOT be measured:** frame rate on real hardware. This computer has no graphics card and one CPU core, and Chromium draws with
SwiftShader (a software renderer). Frame rates from it are meaningless for the target computer and are deliberately not reported.
The student must measure on their own computer(s) with the built-in benchmark (below).

## How the student runs the test on a real computer
1. `npm install`, then `npm run build`, then `npm run preview`, and open the printed address with `/#3d` on the end.
   (The built version is faster than `npm run dev`, so it is the fairer test.)
2. Use a window of about 1280 x 720 or larger. Close other programs and tabs. Plug in a laptop.
3. Click the picture, then try W A S D, the mouse, E on the glowing crystal, and Esc.
4. Press **B**. After 15 seconds a result box appears. Press **Copy report** and paste it into `docs/DEV_RECORD.md`.
5. Press **L** twice to reach "extra load level 2" (the full budget), then press **B** again and paste that report too.
6. The report says PASS if 95% of frames reached 30 FPS (33.3 ms or faster). It prints a warning if the computer is using software rendering.
7. If it fails, the next steps are listed in the final report and decided together with the director.

## Verification summary
- Automated: 194 tests passing (115 earlier and 79 new), type-check clean, build succeeds.
- Mutation check: the 3D code was deliberately broken in 7 ways (no wall collision, leaked listeners, walking without mouse capture, huge interaction reach,
  engine not disposed, WebGL check always yes, picking before drawing). Every break made tests fail. Two weak tests were found this way and strengthened,
  and one real bug (looking-at check ran before the frame was drawn) was found and fixed.
- Real browser (Chromium 153, headless, software rendering). The original 2D game still plays through completely at desktop and phone sizes.
  In the 3D room I checked: real mouse capture, W S A D (the player stops at the Earth dais and at the wall), mouse look (200 px turned the view 25 degrees, as calculated),
  the prompt and E activation, releasing the mouse, extra load levels, the benchmark and its report, leaving and re-entering three times (exactly one canvas each time),
  a 1920 x 1080 window, and WebGL switched off (the fallback message appears, the 3D engine is not downloaded, and the 2D game opens from it).
  No requests left the local origin.
