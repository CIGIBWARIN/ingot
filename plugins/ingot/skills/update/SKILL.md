---
name: update
description: Update Ingot, Claude Code, the plugins and tools, check this project's CLAUDE.md, and find duplicate or dead setup entries. Use when the user asks to update or tidy the setup, or accepts Claude's offer to.
---

# Update

## 1. Everything shared

1. `claude update`. The desktop app updates itself separately: Help > Check for Updates (on a Mac, Claude > Check for Updates).
2. In the project folder: `npx -y github:CIGIBWARIN/ingot#stable` (in Windows PowerShell, `npx.cmd`). If `claude plugin list --json` shows `ingot@ingot` only at user scope, add `--user`.
3. The same command with `--prune` clears entries of deleted projects.
4. Pass on any "Not installed:" block word for word.

## 2. This project

- Run the commands in CLAUDE.md and fix the ones that fail.
- Remove lines about things that are gone, and anything Claude can see in the files. Keep the user's own rules.
- No CLAUDE.md: offer `/ingot:settings tune`.
- Create or refresh the empty file `.claude/.ingot-checked`.

## 3. Tidy the setup

Look first and change nothing. Never open credential files. Look for:

- two servers, skills or plugins that do the same job
- hooks whose script is gone, and permissions for deleted paths
- plugins with no use in 30 days of transcripts (typed commands and hooks may not show there, so say so)
- rules that contradict each other in CLAUDE.md, skills, hooks and memory. Show both with their dates and ask which stands. Never loosen a rule about deploying or deleting without a clear yes.

Propose 10 items at most, each with its reason and how to undo it. Move removed files to `~/.claude/trash/<date>/`; delete nothing. Connectors with the same name may be different accounts, so ask.

## 4. Report

What was updated, what was fixed, whether to restart Claude, and what needs a decision.
