# Earth Under Oath: The Case for a Living World

A space-themed browser game. The Universe has filed a case against Earth, and you are Earth's defender.
(Status: **Task 1 – engineering foundation only.** There is no gameplay yet.)

## Run it

You need [Node.js](https://nodejs.org) 20 or newer. Everything used here is free.

```
npm install        # one time
npm run dev        # play in your browser while you edit (hot reload)
npm run build      # type-check + make the finished game in dist/
npm run preview    # try the built game locally
npm test           # run the automatic tests
npm run typecheck  # check types only
```

## Folder map

| Folder | Purpose |
| --- | --- |
| `src/core` | Scene manager and the save system (no game content) |
| `src/ui` | Screens: title and the placeholder game scene |
| `src/data`, `loom`, `exhibits`, `courtroom`, `verdict`, `audio` | Empty on purpose. Reserved for later tasks |
| `tests` | Automatic tests (development only, not shipped to players) |
| `docs/DEV_RECORD.md` | The student development record |

## How the two core pieces work

**Scene manager** (`src/core/scene.ts`): the game shows one screen ("scene") at a time. `goTo('game')`
cleans up the old scene, empties the page, and builds the new one.

**Save system** (`src/core/save.ts`): progress is stored in the browser's localStorage inside a
numbered "envelope" (`{ version, savedAt, data }`). The version number lets a future update upgrade old
saves. If storage is blocked, full, or holds damaged data, the game still runs from memory and the title
screen warns the player. Unreadable saves are copied to a backup key rather than deleted.

## Rules this project follows

- No runtime dependencies, no network requests, no AI API, no paid services ($0).
- Dev-only tools: Vite, TypeScript, Vitest, jsdom.
