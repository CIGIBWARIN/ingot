---
name: improve
description: Make the way this project gets done faster and less error-prone, from evidence rather than guesses. Given a tip, post, video or link about working with AI, checks whether it holds up and applies it if it does. Use when asked to optimize or speed up a workflow, or whether some advice is true or worth doing.
argument-hint: "[a tip, link or video, or nothing to look at this project]"
---

# Improve

## Given a tip, link or video

1. **Get the claims.** Read the page, or `/watch` the video. Write each claim in one line, with the reason it gives.
2. **Check each one,** and stop once it clearly fails: the original source, the official docs, the best objection, whose numbers they are and what they sell. Ingot's advice library (its path is in the working rules; start with `README.md`) may already have the answer.
3. **Grade it:** solid, plausible, unproven or contradicted. For a plausible one, offer the cheapest test in this project.
4. **Apply what holds up,** after a yes, in the strongest form that fits: a check that fails, a hook, removing the bad examples, a skill, and last a CLAUDE.md line.

Answer with the grade and the reason first. In the Ingot repo itself, add solid and plausible claims to the library in its entry format, then run `node evals/check.mjs`.

## Given nothing

1. **Gather evidence, read-only:** README and docs, `git log` (what gets fixed again and again), past sessions, scripts and scheduled jobs. Compare the project with the library's checklist. It may not be a software project.
2. **Ask what the files can't show:** 5 questions at most in one batch, each with your best guess. What does one full cycle look like, where does time go, what gets redone, who is waited on, what must not change?
3. **Show the current steps,** with assumptions marked, and correct them with the user.
4. **Propose 5 changes at most,** ranked by time saved against effort, each with its evidence and how you'll know it worked. Prefer removing a step, then having Claude do it, then automating it, then adding a tool.
5. **Apply only what's approved,** one at a time, and run each once. Shared systems and other people's processes need their own yes.

Report what changed, how to use it, and what to watch.
