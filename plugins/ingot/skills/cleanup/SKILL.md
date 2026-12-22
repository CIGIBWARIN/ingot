---
name: cleanup
description: Fix the worst problems in an existing project (secrets in code, hidden errors, dead code, over-engineering, useless tests, extra docs and comments) in safe, checked steps you can undo. Use when asked to clean up, simplify or fix old code.
---

# Cleanup

## 1. Make it safe

- Search for secrets and very large files before any commit, and keep both out of git.
- No git: `git init` and commit a baseline. In git: work on a `cleanup` branch, and ask first if there are uncommitted changes.
- Never delete `.env` files, backups, data, logs or archives. Ask.
- Find the one check that proves the project works, and run it for a baseline.

## 2. Show the list, change nothing yet

Rank by real cost, each with its file and reason. Skip pure style.

1. **Secrets** in code or history. Any that were committed must be replaced by the user.
2. **Hidden errors:** swallowed exceptions and bad fallbacks. Use the silent-failure-hunter agent.
3. **Dead code and packages.** Search for uses before calling anything dead.
4. **Over-engineering:** layers and options with one real use.
5. **Copies** that must change together.
6. **Tests** that can't fail for a real bug.
7. **Extra words:** stray summary docs, and comments that say what the code already shows.

## 3. Fix what's approved

One group at a time: change, run the check, commit as `cleanup: <group>`. If the check fails, fix or undo that group before going on.

## 4. Report

What changed and how it was checked, lines before and after, and what needs a decision. Offer to merge.
