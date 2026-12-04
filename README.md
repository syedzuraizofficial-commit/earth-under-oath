# Earth Under Oath: The Case for a Living World

A space-themed browser game. The Universe has filed a case against Earth, and you are Earth's defender.
(Status: **Task 4B – the Tribunal of Measures** (the first real 3D courtroom) on the `feature/3d` branch. The 2D game from Tasks 1-3 is unchanged and still works. The Core Vault itself is not built yet.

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

## Try the 3D courtroom (Task 4B)

Run `npm run build`, then `npm run preview`, and open the address it prints with `/#3d` on the end (the built version is the fairer speed test).
Press **Enter the Tribunal**. The mouse is captured and the Arbiter reads the indictment (about 27 seconds; **E / Space / click** continue, **Enter** skips).
Then explore: **W A S D** move, the mouse looks, **E** inspects what you are looking at, **Esc** frees the mouse.
Developer keys: **F3** shows the stats, **L** adds extra test objects (levels 0, 1, 2), **B** runs a 15-second benchmark you can copy and paste.
`/#spike` opens the plain Task 4A test room, so benchmarks can be compared. If the browser cannot run WebGL, a message explains why and offers the 2D game.
See `docs/TASK4B_REPORT.md`.

## Folder map

| Folder | Purpose |
| --- | --- |
| `src/core` | Scene manager and the save system (no game content) |
| `src/ui` | Screens: title, placeholder courtroom, and the playable Loom (`loom.ts`) |
| `src/data` | Game content as plain data. `exhibit1.ts` holds Exhibit I (pathways, evidence, rules, sources) |
| `src/loom` | Causality Loom logic with no screen code: `types.ts`, `validate.ts` (is this connection right?), `progress.ts` (pathway and thesis completion), `interaction.ts` (what the player does: select, choose a verb, test) |
| `src/game3d` | The 3D game (Babylon.js), loaded only when `#3d` is opened. `movement.ts`, `collision.ts`, `frameStats.ts`, `benchmark.ts`, `palette.ts` have no engine code and are unit-tested. `start.ts` runs a world; `spikeWorld.ts` is the Task 4A test room |
| `src/game3d/tribunal` | The courtroom. **Words are all in `text.ts`**, **positions in `layout.ts`**, the story timing in `story.ts`/`director.ts`, the 3D shapes in `chamber.ts`, `centerpiece.ts`, `doors.ts`, `arbiter.ts` |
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
