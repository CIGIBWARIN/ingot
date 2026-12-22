---
name: start
description: Ingot's entry point. Routes this folder to kickoff (empty), specialize (not tuned), cleanup (messy code) or update (tuned over 30 days ago), else shows status. Use when the user says start or set up, asks what to do here, or accepts Ingot's offer.
---

# Ingot start

## 1. Read the folder

- **Files:** list them, ignoring dotfiles, `desktop.ini` and `Thumbs.db`.
- **Tuning stamp:** check whether `.claude/.ingot-checked` exists (the older `.claude/.claude-setup-checked` counts too), and note its date.
- **Instructions:** check whether `CLAUDE.md`, `.claude/CLAUDE.md` or `AGENTS.md` exists.

## 2. Route

| Folder state | Do |
|---|---|
| Empty | run `/ingot:kickoff` |
| Has code that looks neglected, and the user wants it fixed (stray summary docs, dead files, failing build, no tests anywhere, secrets in code) | offer `/ingot:cleanup` (it tunes the project first if needed) |
| No tuning stamp | run `/ingot:specialize` |
| Stamp older than 30 days | run `/ingot:update` |
| Otherwise | show the status below |

If two rows fit, ask once which the user wants, recommending the first.

## 3. Status (when nothing needs doing)

For the state of the work ("what's next?", what's unfinished), use `/ingot:status`. For the setup, show these in a short table:

- **Category and settings:** the project's category, the reply style and the coaching level, as `/ingot:settings` would show them.
- **Plugins:** which ones are enabled for this project, from `claude plugin list --json` and the project's `.claude/settings.json`.
- **Packs:** any installed in this project.
- **Last tuned:** the date of the stamp.

Then list the commands, one line each:

- `/ingot:status` says where the work stands and what's next
- `/ingot:queue` works through a list of items, one at a time
- `/ingot:specialize` re-tunes the project
- `/ingot:workflow` optimizes how the whole project gets done, not just the code
- `/ingot:cleanup` fixes old code
- `/ingot:delegate` runs one task across several projects and checks each result
- `/ingot:build-to-target` builds to a target and checks the result
- `/ingot:launch-check` runs a website pre-launch check
- `/ingot:advice` vets a tip or video and applies what holds up
- `/ingot:compliance` checks legal, privacy, security, accessibility and licence gaps
- `/ingot:settings` changes the reply style and coaching level
- `/ingot:update` refreshes everything
