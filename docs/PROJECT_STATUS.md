# Project status and snapshot provenance

Last updated: 13 December 2026

## Source snapshot

The published files were prepared from the uploaded `earth-under-oath-m1-pro-copy.rar` archive.

The archive's Git metadata identified:

- Source branch: `feature/gameplay-m1`
- Source HEAD: `0ebb690` — `Milestone 1 (part 1): pure gameplay logic: evidence notes, solar-wind model, Core Vault stations, Loom machine, game session, layouts, transition; 83 new tests`
- Parent: `9647748` — Task 4B Tribunal of Measures

The archive was not a clean checkout. Its working tree had six modified tracked files and four untracked files in addition to the HEAD commit. This published snapshot includes those latest working-copy files rather than reverting them. The `.git` directory itself is not included; therefore this repository publication is a source snapshot and does not import the original local commit graph.

Private handoff notes and the student's interview-preparation development record were intentionally left out of this public portfolio snapshot. The project source, tests, package metadata, milestone reports, and selected screenshots are included.

## Implemented foundations

### 2D Causality Loom

- Exhibit I evidence content and relationship rules.
- Connection validation with specific feedback for wrong links.
- Pathway completion and central thesis support.
- Browser-local progress handling through the existing save system.

### 3D Tribunal of Measures

- Babylon.js 3D courtroom and low-poly Earth centerpiece.
- First-person movement and collision.
- Crosshair inspection and interaction prompts.
- Arbiter-led opening sequence with advance/skip behavior.
- Three archive doors and a Core Vault entrance.
- Performance instrumentation and a development benchmark.

The historical Tribunal report is in `docs/TASK4B_REPORT.md`.

## Milestone 1 gameplay work

The latest committed Milestone 1 change adds pure gameplay logic for:

- Evidence notes.
- Solar-wind simulation.
- Core Vault station state.
- Loom rig/control state.
- Game session and objective state.
- Room layouts and transitions.

The commit message reports 83 new tests for that change.

The uploaded working copy also contained additional, not-yet-committed work:

- Changes in `src/game3d/start.ts`, overlay, tribunal world, shared layout, styles, and a tribunal-start test.
- New Loom-table, play-world, and Vault-world modules.
- A new gameplay-world test.

These files indicate early integration of the gameplay session with the 3D environment, including room changes and world interactables. This should be treated as work in progress until the full app is built, the test suite is run, and the actual browser flow is manually checked.

## Verification status

- `docs/TASK4B_REPORT.md` documents the Tribunal milestone's earlier verification, including 321 automated tests and browser checks for that milestone.
- The latest Milestone 1 commit message reports 83 additional tests.
- The exact uploaded working copy, including its uncommitted integration changes, was not rebuilt or re-tested during this repository import.
- No claim is made here that the complete current snapshot passes `npm test`, `npm run build`, or an end-to-end browser playthrough.
- The historical Intel HD Graphics 4600 benchmark in the earlier reports is not a benchmark of the new Milestone 1 integration.

## Next verification steps

1. Run `npm ci` with the Node version declared in `package.json`.
2. Run `npm run typecheck` and `npm test`; record the exact totals and failures.
3. Run `npm run build` and inspect the production build.
4. Manually test the 2D route, 3D Tribunal, Vault transition, evidence interactions, and the WebGL fallback in a browser.
5. Run the 3D benchmark on the target low-end PC and record a fresh result.

## Public repository hygiene

This snapshot excludes `.git`, `node_modules`, generated build output, private Claude handoff files, and the private interview-preparation development record. No credentials or `.env` files were found in the publishable project files during the import review. Selected game screenshots are stored in `docs/screenshots/`.
