---
name: start
description: The one command to begin with. Starts a new project, sets Claude up for an existing one, or says where the work stands and what to do next. Use when the user says start, asks what to do here, "what's next?" or "where are we?", has a new idea, or accepts Ingot's offer.
argument-hint: "[your idea, 'what's next?', or nothing]"
---

# Start

Look at the folder (ignore dotfiles), then do the first row that fits. Say which one in a few words.

| Folder | Do |
|---|---|
| Empty, or the user brings a new idea | **New project** |
| Any, and the user asks what's next or where things are | **Where things stand** |
| No `.claude/.ingot-checked` file | **Set up** |
| Anything else | **Where things stand** |

## New project

1. **Ask once,** only for what's missing: what it is, who it's for, and the one thing the first version must do. Suggest a default for each. Work out the category (coding, content, agentic, research) yourself.
2. **Choose the simplest setup that can do it.** Say what and why in a line, name one bigger alternative, and go on.
3. **Make the core thing for real:** a page that opens, a script that runs, a finished draft, an answer with sources. Add tooling only when something needs it. For anything visual, follow `/ingot:build`.
4. **Leave it ready:** git with a `.gitignore`, secrets out of the code, and the setup from `${CLAUDE_SKILL_DIR}/../settings/tune.md`. Commit as "first version".
5. Show how to open or use it, then the next step.

## Set up

Follow `${CLAUDE_SKILL_DIR}/../settings/tune.md`. If the project has clear problems (secrets in code, a failing build, dead files), end by offering `/ingot:cleanup`.

## Where things stand

1. Run `node "${CLAUDE_SKILL_DIR}/status.mjs"`, with a folder as its argument if the user named one. It only reads.
2. Answer in 5 lines at most, leaving out any that are empty:
   - **Done:** finished, but not shipped
   - **Running:** work in progress
   - **Waiting on you:** decisions and failing checks
   - **Next:** the one thing you recommend, and why
3. If `.claude/.ingot-checked` is missing, add one line offering `/ingot:settings tune`. If it's over 30 days old, offer `/ingot:update` instead.

Never guess a state: say "unknown". Don't fetch, push, commit or delete to find out, and leave uncommitted files alone.
