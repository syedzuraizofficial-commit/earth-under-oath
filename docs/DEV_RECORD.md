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
