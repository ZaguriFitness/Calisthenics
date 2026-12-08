# Calisthenics app: rules for every change

The app is one big file (`index.html`), hosted on GitHub Pages and used on phones.
The owner's main problem: **a change in one place silently breaks something else**
(example: after fixing the timer, the pause button stopped working). These rules exist to stop that.

## Before any change
1. Run `npm install` (first time) and `npm test`. Note anything already failing, so it is not blamed on the change.
2. Animation or pose change? Read `ANATOMY.md` first and follow it.

## While changing
- Change **only** what was asked. No refactoring, renaming, reformatting or "cleanup" of other code.
- Edit small, targeted pieces of `index.html`. Never rewrite or regenerate a large block from memory:
  that is how unrelated features disappear.
- Shared code (the timer, `TD` 3D viewer, `poseModel`, `prepKeys`, grips, `SND`, `show`) affects many screens.
  If you touch it, say so and test every screen that uses it.

## After the change, before committing
1. `npm test`. Everything must pass.
2. Read the "nothing changed by accident" result:
   - `exercise animations` / `exercise texts` list exactly which exercises changed.
   - If **only** the requested exercises are listed: `npm run accept` and commit `tests/baseline/` with the change.
   - If anything else is listed: that is a regression. Fix it. Never accept it.
3. A bug fix or a new feature gets a new test in `tests/app.spec.mjs`, so it can never break again unnoticed.
4. The owner corrected an animation? Add the rule to `ANATOMY.md` (rule + a line in the corrections log).
5. Run `tools/bump-build.sh` so phones load the new version.

## Report to the owner (in Hebrew)
End every change with: what changed, which tests ran and passed, which exercises' animations changed,
and anything else that was affected. If nothing else changed, say so explicitly.

## Features that must keep working (each has a test)
- Timer: start, pause holds the time, resume, pause survives reopening, reset, cancel, alarm at the end, recent timers.
- Four tabs open: ladders, plans, group class, timer.
- Library search, and opening a result in its ladder.
- Exercise pop-up with texts, 3D animation and its play / pause button.
- Every exercise's texts and animation keyframes (baseline files).

Add a line here, and a test, for every new feature.
