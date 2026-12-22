---
name: update
description: Update Ingot, Claude Code, the plugins and shared tools, clear leftovers from deleted projects, re-check CLAUDE.md, and spring-clean duplicate or dead setup entries. Use when the user asks to update or tidy the setup, or when Claude offers it.
---

# Update

## 1. Everything shared

1. Run `claude update`. This updates the terminal version of Claude Code. The desktop app has its own copy, so in the desktop app also tell the user to use Help > Check for Updates (Claude > Check for Updates on a Mac).
2. In the project folder, run `npx -y github:CIGIBWARIN/ingot#stable`. If `claude plugin list --json` shows `ingot@ingot` only at user scope (no project-scope entry for this folder), add `--user` so a PC-wide setup stays PC-wide. This re-runs the installer, which adds new plugins, removes retired ones, updates the rest along with yt-dlp and the language servers, and re-applies the defaults. In Windows PowerShell, use `npx.cmd`, because the default script policy blocks `npx`.
3. Run `npx -y github:CIGIBWARIN/ingot#stable --prune` to clear plugin entries left by deleted project folders.
4. If either command reports a "Not installed:" block, pass it on word for word.

## 2. This project (when inside one)

- **With a CLAUDE.md:**
  - run each command it lists, and fix any that fail
  - remove lines about files or folders that no longer exist, and folder tours or overviews Claude could learn by reading the code
  - keep the user's own rules
- **No CLAUDE.md, or Claude was never tuned here:** offer `/ingot:specialize`.
- **Afterwards:** create or refresh the empty file `.claude/.ingot-checked`.

## 3. Spring-clean

Look first and change nothing. Read settings and JSON with `node`, and never open credential files.

| Look for | How |
|---|---|
| Servers offering identical tool names | compare the tool list and `claude mcp list` |
| The same skill from several sources | compare the skill list with `claude plugin list --json` and the `skills/` folders |
| Hooks whose script is missing | each hook command in user and project settings |
| Permission entries for deleted paths | the `permissions` lists in those settings |
| Plugins with no recorded use in 30 days | search the last 30 days of transcripts in `~/.claude/projects/` |
| Standing rules that contradict each other (push, merge, deploy, delete, models) | CLAUDE.md, project skills, hooks and this project's memory |

Show contradicting rules side by side with their files and dates, and ask which one stands. Recommend the newest one the user stated, but loosen nothing about deploys or deleting without a clear yes.

Then propose at most 10 items, each with the reason and how to undo it, and ask per item.

- Move removed files to a dated trash folder, `~/.claude/trash/YYYY-MM-DD/`, with a note of where each came from. Delete nothing.
- "No recorded use" isn't no use: typed commands and hooks may not appear in transcripts. Say so.
- Mail or drive connectors with the same name may be different accounts: never treat them as duplicates without asking. Account connectors are turned off in the app, by the user.

## 4. Report

Give one line each for:

- what was updated
- what was fixed
- whether a restart is needed, and if so say "restart Claude"
- any decisions waiting on the user

Then add a tip: `/doctor` checks the setup for problems and suggests trims to CLAUDE.md, `/usage` shows what counts against the plan limits, and `/insights` reports how recent sessions went.
