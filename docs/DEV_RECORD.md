# Development Record – Earth Under Oath

This file is an honest log. It is for the student to read, correct, and use to prepare for the
originality interview. Nothing here should be changed to say something that is not true.

**How to use it:** after each task, read the entry, run the project, change something small, and
fill in the "Student" lines in your own words.

---

## Task 1 – Engineering foundation

### What was built
A Vite + TypeScript project with a title screen, a placeholder game scene, a scene manager, a
failure-safe versioned save system, 19 automatic tests, and a README.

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
Checked by tooling: type-check, 19 tests, production build, no external URLs in the build.
**Not checked:** how it looks and feels in a real browser, on phones, or with a screen reader.
Please open it and look.
