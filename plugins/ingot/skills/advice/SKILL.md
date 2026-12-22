---
name: advice
description: Vet a piece of AI-coding advice (a tip, post, video, talk or repo) and apply what holds up to this project in its strongest form, such as a lint rule, test, hook, skill or CLAUDE.md line. Use when the user shares advice and asks if it's true, worth doing or how to add it. With no argument, checks this project against Ingot's advice library and proposes the top gaps.
argument-hint: "[link, file, video or pasted tip]"
---

# Vet and apply advice

Ingot's advice library is the `advice` folder whose path is in this session's working rules (if it isn't, look for `~/.claude/plugins/cache/ingot/ingot-advice/*/advice`). Read its `README.md` first: it has the index, the grading scale and the entry format.

## With no argument: check this project

Go through the library's **Project checklist**, mark each item as done, missing or not applicable for this project, with the evidence (a file, a command). Propose the 3 gaps that would help most, each with its cost, and apply only the ones the user approves, using step 4 below.

## With advice: vet it, then apply it

### 1. Get the claims

- **Video:** watch it with `/watch`. **Link:** read the page. **Pasted text or a file:** use it as is.
- Write each distinct claim as one imperative sentence, with the mechanism the source gives, or "no mechanism given".
- If the library already covers a claim, say so and skip to its entry's grade.

### 2. Vet each claim

Stop a claim as soon as it clearly fails. Spend about 5 minutes per claim, not more.

1. **Original source.** Clips and threads summarize talks, posts and repos. Find the original and check the summary didn't change the point. Note the real author and date.
2. **Official docs.** Compare with Anthropic's Claude Code docs (best practices, memory, hooks, skills, subagents, costs). Note whether they agree, say nothing, or disagree.
3. **Independent replies.** Search the title or author on Hacker News, Reddit, X and blogs. Note the strongest objection.
4. **Numbers and incentives.** Whose data, what was measured, and is the speaker selling a product or course?
5. **Grade it** with the library's scale: **solid**, **plausible**, **unproven** or **contradicted**.

### 3. Offer a small test

For a plausible claim, propose the cheapest experiment in this project that would show whether it works, such as turning one repeated correction into a lint rule and watching for a week. Run nothing long or costly without a yes.

### 4. Apply it in the strongest form that fits

Show the exact change and get a yes before writing anything. Prefer the first form on this list that can carry the advice:

1. **A check that fails:** a lint rule, test, type or CI step whose error message says what to do instead. Claude can't skip it the way it can skip prose.
2. **A hook:** for something a check can't see that must happen every time.
3. **Remove the bad examples:** list the existing copies of a pattern the advice warns against, and fix or delete them, since Claude copies the codebase more readily than it follows rules.
4. **A skill:** for a multi-step procedure that's needed only sometimes.
5. **A CLAUDE.md line:** last, for judgement a check can't encode. One line with its reason, and keep CLAUDE.md short (60 lines or fewer).

### 5. In the Ingot repo itself

If this folder is the Ingot repo (it has `plugins/ingot-advice/advice/`), add each solid or plausible claim to the matching topic file in the library's entry format, with its sources and grade, and add its line to the index. Propose, but don't make without a yes, any change to the always-on files (`rules.md`, `categories/`, `coach/`), and give its cost in tokens. Then run `node evals/check.mjs`.

## Report

A short table: claim, grade, the one-line reason, and how it was applied (or why not). End with the next step.
