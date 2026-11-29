# Earth Under Oath: The Case for a Living World

A space-themed browser game. The Universe has filed a case against Earth, and you are Earth's defender.
(Status: **Task 4A – Babylon.js 3D technical spike** on the `feature/3d` branch. The 2D game from Tasks 1-3 is unchanged and still works. Functional, not final art. The current look is a temporary placeholder, not the final art direction.)

## Run it

You need [Node.js](https://nodejs.org) **22.22.2 or newer on 22.x, 24.15 or newer, or 26+**. Everything used here is free.
The strictest development tool (jsdom 31, used only by the tests) sets this range; Vitest 5 also needs Node 22.12+, so
Node 20 is not supported. Players only need a web browser, not Node.

```
npm install        # one time
npm run dev        # play in your browser while you edit (hot reload)
npm run build      # type-check + make the finished game in dist/
npm run preview    # try the built game locally
npm test           # run the automatic tests
npm run typecheck  # check types only
```

## Try the Loom

Run `npm run dev`, open the address it prints, press **Begin the Case**, then **Enter Exhibit I**.
Inspect evidence cards, select a **From** and a **To** fragment, choose a relationship word, and press **Test connection**.
Complete all three pathways to support the central case. Progress is kept while the page stays open, but is not saved yet.

## Try the 3D test room (Task 4A spike)

Run `npm run build`, then `npm run preview`, and open the address it prints with `/#3d` on the end (the built version is the fairer speed test).
Click the picture to capture the mouse. W A S D move, the mouse looks, **E** (or click) activates the glowing crystal, **Esc** releases the mouse.
**F3** hides the stats, **L** adds extra test objects (levels 0, 1, 2), **B** runs a 15-second benchmark you can copy and paste.
If the browser cannot run WebGL, a message explains why and offers the 2D game. See `docs/TASK4A_SPIKE_REPORT.md`.

## Folder map

| Folder | Purpose |
| --- | --- |
| `src/core` | Scene manager and the save system (no game content) |
| `src/ui` | Screens: title, placeholder courtroom, and the playable Loom (`loom.ts`) |
| `src/data` | Game content as plain data. `exhibit1.ts` holds Exhibit I (pathways, evidence, rules, sources) |
| `src/loom` | Causality Loom logic with no screen code: `types.ts`, `validate.ts` (is this connection right?), `progress.ts` (pathway and thesis completion), `interaction.ts` (what the player does: select, choose a verb, test) |
| `src/game3d` | The 3D test room (Babylon.js). Loaded only when `#3d` is opened. `movement.ts`, `frameStats.ts`, `benchmark.ts` have no engine code and are fully unit-tested |
| `src/exhibits`, `courtroom`, `verdict`, `audio` | Empty on purpose. Reserved for later tasks |
| `tests` | Automatic tests (development only, not shipped to players) |
| `docs/DEV_RECORD.md` | The student development record |

## How the two core pieces work

**Scene manager** (`src/core/scene.ts`): the game shows one screen ("scene") at a time. `goTo('game')`
cleans up the old scene, empties the page, and builds the new one.

**Save system** (`src/core/save.ts`): progress is stored in the browser's localStorage inside a
numbered "envelope" (`{ version, savedAt, data }`). The version number lets a future update upgrade old
saves. If storage is blocked, full, or holds damaged data, the game still runs from memory and the title
screen warns the player. Unreadable saves are copied to a backup key rather than deleted.

**Causality Loom data model** (`src/loom`, `src/data/exhibit1.ts`): Exhibit I has three independent pathways of four
evidence fragments each. A connection is correct only if the source fragment, the destination fragment AND the relationship
verb all match one rule. Wrong attempts return specific feedback. A pathway is complete when all its rules are made; the central
thesis is supported only when all three pathways are complete. No rule links two pathways. Nothing here draws anything yet.

## Rules this project follows

- One runtime dependency, approved by the director: `@babylonjs/core` (free, Apache-2.0), pinned to exactly 9.35.0. No network requests, no AI API, no paid services ($0).
- Dev-only tools: Vite, TypeScript, Vitest, jsdom.
- Recovering the 2D prototype: `git checkout prototype-2d-v1` (the accepted Task 3 state).
