# Development Record – Earth Under Oath

This file is an honest log. It is for the student to read, correct, and use to prepare for the
originality interview. Nothing here should be changed to say something that is not true.

**How to use it:** after each task, read the entry, run the project, change something small, and
fill in the "Student" lines in your own words.

---

## Task 1 – Engineering foundation

### What was built
A Vite + TypeScript project with a title screen, a placeholder game scene, a scene manager, a
failure-safe versioned save system, 20 automatic tests, and a README.

### Why
The game needs a reliable base before any gameplay. If saving or screen switching is shaky, every later
feature inherits the problem.

### How it works (plain language)
- **Scene manager:** one screen at a time. Switching = clean up old screen, empty the page, build the new one.
- **Save system:** progress is written to localStorage as `{ version, savedAt, data }`. On load, the data is
  checked. Bad fields become defaults. If anything fails, the game continues in memory.
- **Tests:** small programs that check the code does what we say, including when storage breaks.

### Who did what
| Item | Source |
| --- | --- |
| Project concept, theme, three exhibits, three verdicts, Causality Loom idea, tech stack, $0 rule | Project brief supplied to Claude (author of the brief: **student to fill in**) |
| All Task 1 code, tests, README, this record | Written by Claude (AI), from the brief and approved Task 1 scope |
| Gameplay and creative decisions so far | None made in this task. Nothing is claimed here |

### Student decisions (fill in yourself)
- [ ] Title screen wording: which lines do you want to keep or change?
- [ ] Colours and mood: do you like the gold-on-dark-blue look?
- [ ] Anything else you decided: _______

### Student experiments (fill in yourself, only what you really did)
- [ ] Ran `npm run dev` and opened the title screen.
- [ ] Changed the title tagline in `src/ui/title.ts` and saw it update.
- [ ] Ran `npm test`, then broke a test on purpose and watched it fail.

### Interview prep: could you explain these in your own words?
1. What is a scene, and what does `goTo` do?
2. What happens if the player's browser blocks saving? Why did we design it that way?
3. Why does the save have a version number?
4. Why are there no libraries in the finished game?

### Task 1 corrections (after ChatGPT director review)
These changes were requested by ChatGPT and implemented by Claude (AI). The student made no decisions here.
- **Node version:** README and `package.json` now state the real requirement (Node 22.22.2+ on 22.x, 24.15+, or 26+).
  Reason: the test tools (jsdom 31 and Vitest 5) do not support Node 20. Option chosen by Claude, pending director approval.
- **Title screen:** removed the "Restart the Case" button because it did not actually reset progress.
  First visit shows "Begin the Case"; saved progress shows "Continue".
- **Look:** the gold-on-dark-blue style is marked as a temporary placeholder in the code and README.

### Verification status (what was and was not checked)
Checked by tooling: type-check, 20 tests, production build, no external URLs in the build.
**Not checked:** how it looks and feels in a real browser, on phones, or with a screen reader.
Please open it and look.


---

## Task 2 – Exhibit I data model and validation logic (no screen yet)

### What was built
- `src/loom/types.ts`: the shapes of the data (pathways, evidence fragments, verbs, rules, results, progress).
- `src/data/exhibit1.ts`: all Exhibit I content: 3 pathways, 12 evidence fragments, 8 verbs, 9 connection rules,
  9 "tempting wrong link" feedback entries, 3 sources, and the central question.
- `src/loom/validate.ts`: `checkConnection` (is this connection right, and what should we tell the player?) and
  `findDataProblems` (spots mistakes if you edit the data).
- `src/loom/progress.ts`: `attemptConnection`, pathway completion, and thesis support.
- Tests: 57 new tests in `tests/loom-*.test.ts`.

### Why
This is the rule book for the signature mechanic. A screen can be drawn later, but the game must first know, correctly,
what counts as a scientifically valid link. Keeping content (data) apart from rules (logic) means the science text can be
edited without risking the logic.

### How it works (plain language)
- **Fragments** are the evidence cards. Each belongs to exactly one pathway.
- A **rule** says: "from fragment X to fragment Y, with verb V, is valid", plus why, plus a hint if the verb is wrong.
- `checkConnection` asks, in order: do both fragments exist? Is it the same fragment twice? Are they in different pathways
  (always rejected)? Do they match a rule (then is the verb right)? Is it the right pair backwards? Is it a known tempting
  mistake (it has its own message)? Otherwise a generic message that names the pathway.
- "Interacts with" and "reacts with" are accepted in either direction (`eitherDirection`), because those relationships go both ways.
- **Pathway complete** = every rule in that pathway has been made. **Thesis supported** = all three pathways complete.
  Completing one pathway never completes another.
- Progress is a plain list of rule ids, and every update returns a new object.

### Who did what
| Item | Source |
| --- | --- |
| Three-pathway design, scientific requirements, verb ideas, acceptance criteria | Approved by ChatGPT (director) from Gemini's specification |
| All Task 2 code, tests, the wording of every explanation and feedback message, the choice of which wrong links get custom feedback, this record | Written by Claude (AI) |
| Student decisions in this task | None recorded. Nothing is claimed here |

Science text was drafted by Claude from the three approved sources (read during this task) and **still needs a human review**.

### Decisions Claude made that need approval (not student decisions)
1. Path structure: A and B use the middle fragment as a hub (the field; the oxygen). C is a straight chain.
2. "Interacts with" and "reacts with" work in either direction; the other six verbs are one-way.
3. Eight verbs are used. "Helps regulate" was listed as an example but no approved link needed it, so it was left out.
4. Wrong-verb hints point at the idea without printing the correct verb (a test checks this).
5. Great Oxidation Event timing is quoted from the archived NASA report as "about 2.4 to 2.3 billion years ago". The start of
   oxygen-producing photosynthesis is never given as one date.

### Student decisions (fill in yourself)
- [ ] Which wording in the evidence cards do you want to change so it sounds like you?
- [ ] Are there other tempting wrong links you want players to get feedback for?
- [ ] Anything else you decided: _______

### Student experiments (fill in yourself, only what you really did)
- [ ] Ran `npm test` and read the names of the tests.
- [ ] Changed one verb in a rule in `src/data/exhibit1.ts` and watched which tests failed.
- [ ] Tried to add a rule that links two pathways and saw the data check catch it.

### Interview prep: could you explain these in your own words?
1. Why are the three pathways not connected to each other? What does "convergence of evidence" mean?
2. What three things must match for a connection to be correct?
3. Why does the game say "helps reduce" instead of "prevents" for the magnetic field?
4. Why does the game not give one date for when oxygen-producing photosynthesis began?
5. What does a pathway need to be complete, and what does the thesis need?

### Verification status
Checked by tooling: type-check, 77 tests (including 4 deliberate code breaks that the tests caught), production build, no network
code. **Not checked:** the science text by an expert or the director, any screen (none exists yet), real browsers.


### Task 2 science correction (after ChatGPT director review)
Requested by ChatGPT and made by Claude (AI). The student made no decisions here.
- **What changed:** in `src/data/exhibit1.ts`, the scientific explanation of "Oxygen-producing photosynthesis" no longer says
  flatly that it "evolved before the Great Oxidation Event". It now says it may have evolved much earlier, that the precise onset
  remains debated, and that some estimates place it close to the Great Oxidation Event.
- **Why:** NASA's archived report says estimates range from before 3.7 billion years ago to about 2.4 to 2.3 billion years ago,
  so a definite "before" was too strong. The fragment's caveat and source were left as they were.
- **Nothing else changed:** no gameplay logic, relationships or other science text.
- **Open question for the director:** a few other sentences still say the same thing more definitely (see the final report).
  They were left alone because this correction was limited to one sentence.
- **Verification:** type-check, 77 tests and production build re-run after the change. Not re-checked by a science reviewer or in a real browser.


### Task 2 wording consistency correction (after ChatGPT director approval)
Requested and worded by the ChatGPT director; applied by Claude (AI). The student made no decisions here.
- **What changed:** two sentences in `src/data/exhibit1.ts` that said oxygen-producing photosynthesis "began before" the Great Oxidation
  Event now say that evidence indicates it was present before the event while its precise evolutionary origin remains debated.
  - the caveat on "Great Oxidation Event" (it also now says biological oxygen production and/or geology helped make the event possible);
  - the feedback for the photosynthesis / Great Oxidation Event wrong link.
- **Why:** to match the earlier correction and NASA's archived report, which says the timing of the onset is debated.
- **Tests:** the old check for the words "before this event" was replaced by checks for the qualified wording, and one new test
  confirms the uncertainty is kept in all three places and that no text says flatly "began/evolved before". Nothing was weakened or removed.
- **Unchanged:** the NASA source reference, evidence relationships, gameplay logic and all other science text.
- **Verification:** type-check, all tests and production build re-run. Not reviewed by a science expert or in a real browser.


### Task 2 final verification summary (as approved by the director)
This summary is added at the end. The earlier Task 2 entries above are historical and were left unchanged.
Re-measured by Claude (AI) after the last Task 2 correction:
- **Node version:** v22.23.5.
- **Tests:** 78 passing (5 test files).
- **TypeScript:** zero errors.
- **Production build:** successful (5.04 kB JS, 1.73 kB CSS, 0.66 kB HTML).
- **Runtime dependencies:** none.
- **Real-browser verification:** none yet. Nothing in Task 2 has been opened in a browser, and the student still needs to
  run `npm run dev` and look at the game.


---

## Task 3 – First playable Causality Loom (Exhibit I prototype)

### What was built
- `src/loom/interaction.ts`: what the player does, as plain functions: inspect a card, select From/To, choose a verb, swap, clear, test the connection.
  It asks `attemptConnection` (Task 2) whether the connection is right. It contains no science rules.
- `src/ui/loom.ts`: the screen. It draws the three pathways, the 12 evidence cards, the relationship words, the feedback box, pathway
  progress and the central case. It contains no science content either (a test checks this).
- `src/core/scene.ts`: a new `loom` scene and a small in-memory `session` so progress survives leaving and re-entering the Loom.
- `src/ui/game.ts`: the placeholder courtroom now has an "Enter Exhibit I" button.
- `src/style.css`: simple functional layout (one column on phones, two columns on wide screens). Still placeholder styling, not final art.
- Tests: `tests/loom-interaction.test.ts` and `tests/loom-ui.test.ts`.

### Why
This is the first time the game can actually be played. Keeping the "what the player does" logic separate from the drawing code means
it can be tested without a browser, and the later art-and-animation tasks can replace the screen without touching the rules.

### How it works (plain language)
1. You press **Inspect** on a card to read the science, the plain-words version, the caveat and the source.
2. You press **Select** on two cards. The first is **From**, the second is **To**. (Swap exchanges them.)
3. You pick one relationship word and press **Test connection**.
4. The game asks the Task 2 rules. Correct: the connection is added, the pathway progress goes up, and you see why it is valid.
   Wrong: you see specific feedback, and your selection stays so you can change the word or swap direction.
5. The screen never blocks you from choosing cards in different pathways. The rules reject those and explain why. This keeps the
   screen free of science rules.
6. A pathway is complete after its 3 connections. The central case becomes "supported" only when all 3 pathways are complete.

### Who did what
| Item | Source |
| --- | --- |
| Required functionality and acceptance criteria for Task 3 | Approved by ChatGPT (director) |
| All Task 3 code, tests, on-screen wording (instructions, headings, button text), layout choices, this record | Written by Claude (AI) |
| Student decisions in this task | None recorded. Nothing is claimed here |

### Decisions Claude made that need approval (not student decisions)
1. Controls: Inspect / Select buttons and radio buttons, no drag-and-drop (simple, keyboard and touch friendly).
2. After a correct connection the builder clears. After a mistake it keeps the selection so the player can adjust it.
3. Choosing a third fragment replaces the "To" fragment.
4. Only one card's details are open at a time.
5. Small change to Task 1 core: `SceneContext` now carries an in-memory `session` (not saved to localStorage).
6. The courtroom's "Back to Title" button stays first in the page; "Enter Exhibit I" comes after it. The courtroom label now reads
   "Courtroom (placeholder)".
7. The relationship words are laid out in columns so the whole builder and its feedback fit on a laptop screen.

### Student decisions (fill in yourself)
- [ ] Which instruction wording on the Loom screen do you want to change?
- [ ] Is the order Inspect, Select, Choose word, Test easy to follow? What would you change?
- [ ] Anything else you decided: _______

### Student experiments (fill in yourself, only what you really did)
- [ ] Ran `npm run dev` and played all three pathways to the end.
- [ ] Tried connecting cards from two different pathways and read the feedback.
- [ ] Changed one piece of on-screen text in `src/ui/loom.ts` and saw it update.

### Interview prep: could you explain these in your own words?
1. What is the difference between `interaction.ts` and `ui/loom.ts`? Why are they separate?
2. Why does the screen allow you to pick cards from different pathways if the game rejects the connection?
3. What happens to your selection after a wrong answer, and after a right answer? Why?
4. How does the game decide the central case is supported?
5. Where is progress kept right now, and what happens when you refresh the page?

### Verification status
**Automated (by Claude):** type-check, 115 tests (78 earlier + 37 new covering the player workflow in a simulated page), production build.
**Real browser (by Claude, headless Chromium):** the built game was served locally and a full playthrough was driven by real clicks at a
1280x800 desktop size and a 390x844 phone size. Checked: all 9 connections complete, thesis supported, wrong verb and cross-pathway
feedback shown, no horizontal scrolling, every button and radio at least 44px tall, feedback visible after testing, no console
errors, no requests to outside servers. Screenshots were looked at. This found one real problem (the feedback was cut off at the bottom
of the side panel on a short laptop screen), which was fixed.
**Not checked:** a student's own inspection with `npm run dev`; real phones; Safari or Firefox; screen readers; full keyboard-only play
by hand (focus is kept on the clicked button, which is tested, but nothing more); the science text by an expert.


---

## Task 4A – Babylon.js 3D technical spike (branch `feature/3d`)

### What was built
A small, working 3D test room to prove the technology before we invest in the real game. It is **not** the courtroom, a story scene or Loom gameplay.
- A circular stone room with pillars and a glowing ceiling ring, a floating low-poly Earth on a dais with two turning rings, and one glowing crystal you can activate.
- First-person movement (W A S D), mouse look with pointer lock, Esc releases the mouse, a prompt and "E" interaction.
- A development readout (FPS, frame time, draw calls, visible triangles, canvas size) and a 15-second benchmark whose result can be copied.
- The 3D engine is a separate lazy-loaded chunk. If WebGL is unavailable, a message and a way back appear. Leaving the room disposes everything.
- Details and measurements: `docs/TASK4A_SPIKE_REPORT.md`. Screenshots: `docs/screenshots/`.
- The 2D game is untouched (tag `prototype-2d-v1`, and the `main` branch was not changed).

### Why
The director wants a 3D game. Before building it we must know that it works in our tools, stays small, and can run on an older computer.

### How it works (plain language)
- **Pure logic vs drawing.** Walking maths (`movement.ts`), frame statistics and the benchmark have no Babylon code. They can be tested like arithmetic.
  Babylon is only used to draw (`spikeWorld.ts`) and to point at things (`interaction.ts`).
- **A frame** (about 60 times a second at best): read the keys and mouse, move the player, spin the Earth, point the camera, let Babylon draw,
  check what the player is looking at, record how long it took.
- **Pointer lock** hides the cursor and gives raw mouse movement, like in any first-person game. The browser, not our code, releases it on Esc.
- **Lazy loading:** the 3D code is downloaded only when `#3d` is opened, so the title screen and 2D game stay small and fast.
- **Render scale:** on a big screen we draw 1280 x 720 pixels and the browser stretches the picture, which is much cheaper for weak graphics cards.
- **Interaction:** an invisible ray from the centre of the screen finds the first object it hits. If that object is registered as usable, the prompt appears.

### Who did what
| Item | Source |
| --- | --- |
| Decision to move to 3D, to use Babylon.js 9.35.0, the scope of this spike, the budgets and acceptance criteria | Director (ChatGPT) |
| All Task 4A code, tests, measurements, documentation and the look of the test room | Written by Claude (AI) |
| Student decisions in this task | None recorded. Nothing is claimed here |

### Decisions Claude made that need approval (not student decisions)
1. The test room opens through `#3d` in the address, not a button on the title screen (so the existing title screen and its tests stay unchanged).
2. A small "extra load" mode (level 0, 1, 2) so a computer can be tested at the full budget, not only with the light room.
3. The benchmark passes if 95% of frames reach 30 FPS, after ignoring the first second.
4. The development readout is always visible in this spike. The real game should hide it unless a development switch is on.
5. The crystal sits directly in front of the start position so the interaction is found immediately. It blocks the view of the Earth from there.

### Student decisions (fill in yourself)
- [ ] What should the first thing you see in the 3D courtroom be?
- [ ] Is it better for the player to start facing the Earth, or facing something else?
- [ ] Anything else you decided: _______

### Student experiments (fill in yourself, only what you really did)
- [ ] Ran the built game with `npm run preview`, opened `/#3d` and walked around.
- [ ] Ran the benchmark (B) at level 0 and at level 2 on your own computer and pasted both reports into this file.
- [ ] Changed `WALK_SPEED` in `src/game3d/movement.ts` and saw the difference.
- [ ] Changed a colour in `src/game3d/spikeWorld.ts`.

### Your computer's benchmark results (student to paste, not yet measured)
Level 0: _______
Level 2: _______

### Interview prep: could you explain these in your own words?
1. Why is the walking maths separate from the Babylon code?
2. What is pointer lock, and who releases it when you press Esc?
3. What does "lazy loading" mean and why do we use it for the 3D engine?
4. What does the render scale do, and why does it help older computers?
5. How does the benchmark decide PASS or FAIL?

### Verification status
**Automated (by Claude):** 194 tests (115 earlier + 79 new), type-check, production build, 0 vulnerabilities. The 3D code was deliberately broken 7 ways
and the tests caught every break (this also found two weak tests and one real bug, all fixed).
**Real browser (by Claude, headless Chromium, software rendering):** the 2D game still plays through; the 3D room starts, captures the mouse, walks, turns, stops at the
wall, shows the prompt, activates the crystal, switches load levels, runs the benchmark, can be left and re-entered, caps the render size at 1280 x 720, and shows
a helpful fallback when WebGL is off.
**Not checked:** any frame rate on real hardware (the student must run the benchmark); the Esc key itself (the browser handles it and automation cannot press it,
only the game's reaction to the release was checked); browsers other than Chromium; touch devices; screen readers.


---

## Task 4B – The Tribunal of Measures (branch `feature/3d`)

### What was built
The first recognisable version of the real game: a 3D courtroom you can walk around, with a short skippable opening where the Arbiter reads Earth's indictment.
- A title card, then the opening (about 27 seconds on its own; E / Space / click continue it, Enter skips it).
- A circular chamber with a tall dome and monumental ceiling, twelve dark basalt pillars, a raised platform with a Causality Loom table, a floating Earth,
  the Arbiter (a colossal non-human measuring instrument), and three sealed archive doors. The Core Vault (Door I) is visibly the available one.
- First-person walking and looking, collision, E to inspect the Earth, the Loom, the Arbiter and the three doors, an objective in the corner, and Esc to free the mouse.
- Details, numbers and screenshots: `docs/TASK4B_REPORT.md` and `docs/screenshots/`.
- The 2D game is untouched (tag `prototype-2d-v1`). `#3d` now opens the courtroom; `#spike` opens the plain Task 4A test room.

### Why
The director wants judges to feel they entered another world, not a worksheet. This is the first step: a place worth exploring and a story beat that explains why you are there.

### How it works (plain language)
- **Where things are** (`layout.ts`): all positions are numbers in one file. Tests check things like "the Earth is not hidden behind anything" and "every door can be reached".
- **What the player reads** (`text.ts`): every word of the opening, notes, prompts and objectives is in this one file, so it is easy to change.
- **The director** (`director.ts`): decides what phase the story is in (title card, opening, hand-over, playing), what the Arbiter says, where the camera glides,
  how bright the room is, what the objective is. It has no Babylon code, so it is tested like arithmetic.
- **Collision** (`collision.ts`): the floor is a circle with round obstacles. If you walk into one, you are pushed to its edge and slide along it.
- **Shapes** (`chamber.ts`, `centerpiece.ts`, `doors.ts`, `arbiter.ts`): everything is built from simple shapes (cylinders, boxes, rings, spheres). Repeated parts such as the
  pillars are copies of one shape, which are drawn in one go. This is how it stays fast on older computers.
- **Colours** (`palette.ts`): the six palette colours. Every colour in the room comes from these or a darker/lighter shade of them.
- **Why a title card:** browsers only let a page capture the mouse after a click, so the click on "Enter the Tribunal" does that and starts the story.

### Who did what
| Item | Source |
| --- | --- |
| The direction: courtroom elements, the Arbiter of Measures, the Last Cartographer, the central question, the six colours, the 10-minute judging window, the acceptance criteria | Director (ChatGPT), using Gemini's provisional creative direction |
| All code, tests, measurements and documentation | Written by Claude (AI) |
| The courtroom's layout and look: where things stand, the Arbiter's design (eye, rings, dividers), the door emblems, the Loom table, the camera moves and lighting | Designed by Claude from the director's brief |
| **Every word on screen** (the five opening lines, the notes, prompts and objectives) | **Written by Claude, provisionally.** The student and Gemini should rewrite them |
| Student decisions in this task | None recorded. Nothing is claimed here |

### Decisions Claude made that need approval (not student decisions)
1. The Earth floats above the Loom table on one platform in the centre, with the Arbiter hanging above it. (The Earth stays unobstructed, and the Arbiter clears it by about 5 degrees.)
2. A taller dome (peak 19 m) so the Arbiter can be a true colossus (about 36 degrees across) and still fit.
3. The three doors stand at compass angles 300, 0 and 60 degrees, so all three can be seen from the entrance. Core Vault on the left, First Breath in the middle, Ocean's Secret on the right.
4. The opening is five lines (about 27 s), advances by itself, and can be skipped. The camera visits the Earth, the Arbiter, then the Core Vault door.
5. The Earth must be approached to inspect it (6.5 m). The Arbiter can be inspected from anywhere, through a large invisible target.
6. The objective sequence: inspect the Earth, then examine the three doors (0 of 3), then go to Door I.
7. The Core Vault note includes "[Prototype: this vault opens in the next build.]". Remove it when the vault exists.
8. The Loom table can be inspected but has no mechanic yet.
9. The developer stats are hidden unless F3 is pressed. The extra-load test levels are 0, 20 and 40 spheres, which brings the scene up to the budget ceiling at level 2.
10. The word "Cartographer" is used once in the Arbiter's speech; "The Last Cartographer" is not yet shown to the player.

### Student decisions (fill in yourself)
- [ ] How should the Arbiter sound: cold, curious, weary, fair? Rewrite its five opening lines in your own words in `src/game3d/tribunal/text.ts`.
- [ ] Who is the Cartographer, and does the player ever see themselves or hear their name?
- [ ] What should the Loom table look like, and what should it feel like to use?
- [ ] Do the three doors look the way you imagined? Which emblem would you change?
- [ ] Anything else you decided: _______

### Student experiments (fill in yourself, only what you really did)
- [ ] Played the courtroom from the title card to the end of the opening, and then explored.
- [ ] Changed one line in `text.ts` and saw it appear in the opening.
- [ ] Changed a colour in `palette.ts` and saw the room change.
- [ ] Moved the Earth up or down in `layout.ts` (`EARTH_CENTER`), ran `npm test`, and read which tests failed and why.
- [ ] Ran the benchmark on your own computer and pasted the reports below.

### Your computer's benchmark results for the courtroom (student to paste, not yet measured)
Level 0 (the real scene): _______
Level 2 (the stress test): _______

### Interview prep: could you explain these in your own words?
1. Why does every word the player reads live in one file (`text.ts`)? What would you change first?
2. What does the director do, and why does it contain no Babylon code?
3. How does collision work? What happens when you walk into a pillar?
4. Why does the game start with a title card instead of starting straight away?
5. Why does the courtroom stay fast? Name two things we did.
6. Why are the pillars "copies" of one shape?

### Verification status
**Automated (by Claude):** 321 tests (194 earlier + 127 new), type-check, production build, 0 vulnerabilities. The courtroom was deliberately broken 10 ways and every break made tests fail
(this found one real bug and one test gap, both fixed).
**Real browser (by Claude, headless Chromium, software rendering):** the whole flow from the title card through the opening (typing, E, Enter, auto-play), walking, collision,
inspecting the Earth, the Arbiter and two doors, load levels, the benchmark, and the WebGL-off fallback. No page errors. The 2D game still plays through.
**Not checked:** frame rate on real hardware (the student must run the benchmark); the Esc key itself; browsers other than Chromium; touch devices; screen readers.
