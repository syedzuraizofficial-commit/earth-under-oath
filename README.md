# Earth Under Oath: The Case for a Living World

**Earth Under Oath** is an original browser-based 3D courtroom investigation game. The Universe has filed a case against Earth; the player investigates evidence, reasons about the conditions that support life, and builds a case through the Causality Loom.

The project combines scientific reasoning, evidence analysis, a first-person 3D tribunal, and a distinctive evidence-connection mechanic. The intended first playthrough is approximately 5–8 minutes.

## Current development stage

The project contains two established foundations:

- **Causality Loom (2D prototype):** Exhibit I evidence fragments, relationship rules, validation feedback, pathway progress, and thesis support.
- **3D Tribunal of Measures:** a Babylon.js courtroom, first-person movement, interaction prompts, an Arbiter-led opening, three archive doors, and performance instrumentation.

The current local snapshot also contains **Milestone 1 gameplay work**: evidence-note state, a solar-wind model, Core Vault station logic, Loom rig/control logic, session state, room layout, and transitions. The latest working copy includes early integration of this gameplay state into the 3D world, plus new world-building modules and tests. That integration is still a work in progress and has not been verified end-to-end in a browser in this published snapshot.

See [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md) for the exact snapshot provenance and verification limits.

## Screenshots

| Title screen | Tribunal chamber |
| --- | --- |
| ![Earth Under Oath title screen](docs/screenshots/title-screen.jpg) | ![3D tribunal chamber](docs/screenshots/tribunal-chamber.jpg) |

| Inspecting Earth | Core Vault door |
| --- | --- |
| ![Inspecting Earth in the tribunal](docs/screenshots/earth-inspection.jpg) | ![The Core Vault door](docs/screenshots/core-vault-door.jpg) |

## Technology

- TypeScript (strict mode)
- Vite
- Babylon.js `9.35.0`
- Vitest and jsdom for automated tests

The only runtime dependency is `@babylonjs/core`, pinned to `9.35.0`. The project is designed around a $0 software/asset budget and a low-end-PC performance target. No runtime AI API is required.

## Run locally

The project requires Node.js `22.22.2` or newer on 22.x, `24.15` or newer on 24.x, or `26+`.

```bash
npm ci
npm run dev
```

For the production build and preview:

```bash
npm run build
npm run preview
```

Run the automated tests and type-check with:

```bash
npm test
npm run typecheck
```

## Try the game

With the development server running, open the URL printed by Vite. The existing 2D game is available from the title screen. The 3D Tribunal is available at `/#3d`; the earlier technical test room is available at `/#spike`.

In the 3D Tribunal:

- **W / A / S / D:** move
- **Mouse:** look around while the pointer is captured
- **E:** inspect or interact with the object under the crosshair
- **Esc:** release the mouse
- **E / Space / click:** advance the Arbiter's opening
- **Enter:** skip the opening
- **B:** run the development benchmark

Some debug/benchmark controls are intended for development, not normal play.

## Repository map

| Path | Purpose |
| --- | --- |
| `src/core/` | Scene manager and failure-safe versioned save system |
| `src/ui/` | Title, 2D Loom, and 3D entry screens |
| `src/data/` | Exhibit I evidence and scientific content |
| `src/loom/` | Evidence connections, validation, and progress rules |
| `src/game3d/tribunal/` | Tribunal geometry, story, interaction state, and layout |
| `src/game3d/gameplay/` | Milestone 1 evidence, Vault, Loom, session, world, and transition logic |
| `tests/` | Automated unit and runtime-behavior tests |
| `docs/` | Milestone reports, project status, and screenshots |

## Verification notes

[`docs/TASK4B_REPORT.md`](docs/TASK4B_REPORT.md) records the verification performed for the Tribunal milestone, including its historical automated-test and browser-check results. The latest committed Milestone 1 change reports 83 new tests in its commit message. The archive used for this repository snapshot also contained additional uncommitted integration changes. Those latest changes have not been re-tested as part of this publication, so the earlier report must not be interpreted as verification of the entire current snapshot.

## Project principles

- Ground scientific claims in evidence and qualify uncertainty.
- Preserve the existing working 2D prototype while developing the 3D experience.
- Keep code modular, testable, and beginner-readable.
- Respect third-party asset licences and attribution requirements.
- Do not claim a test, build, or hardware benchmark passed unless it was run and recorded for the relevant snapshot.
