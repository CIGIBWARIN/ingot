# Ingot advice library

Last reviewed: 2026-12-17. A source marked "opened" was re-read on that date; the others were not rechecked since.

This is the sourced advice behind Ingot's always-on rules. Ingot loads only a short distilled version into every session (`rules.md`, `categories/`, `coach/`). This folder holds the full reasoning, each piece graded by its evidence, so a rule can be traced back to why it exists, and so new advice can be weighed against what's already here.

## Topics

| File | Covers |
|---|---|
| [verification.md](verification.md) | Giving Claude a check to run, evidence over "done", testing like a user |
| [codebase.md](codebase.md) | The code as the strongest prompt: copied patterns, corrections turned into checks, bad examples removed |
| [context.md](context.md) | Context limits, `/clear`, compaction, CLAUDE.md size and content, state for long work |
| [planning.md](planning.md) | Plans, specs, specific prompts, examples, model and effort |
| [delegation.md](delegation.md) | Subagents, parallel sessions, reviewers, unattended runs, permissions |
| [myths.md](myths.md) | Popular advice the evidence doesn't support, and what the productivity studies say |

## Grades

- **solid:** has a mechanism (why it works), and is backed by official guidance or a controlled study, plus at least one independent source.
- **plausible:** has a mechanism and one credible source, or several sources whose numbers are only anecdotes. Worth trying; check it in your own project.
- **unproven:** big claims, no mechanism, no tradeoffs. Kept so it isn't re-added without new evidence.
- **contradicted:** the evidence points the other way.

Official guidance means Anthropic's Claude Code docs and engineering posts. Where they changed over time, the current docs win and the entry says what changed.

## Entry format

```
### Imperative advice in one line
**Grade:** solid. **Why:** the mechanism. **Cost:** the tradeoff.
**Do it:** the concrete feature, command or file. **In Ingot:** where Ingot applies it, or "on request".
**Sources:** links, with author and date, and the date each was last opened.
```

## How advice gets in

Run `/ingot:improve <link, video or tip>`. It finds the original source, compares it with the official docs, looks for independent critiques, checks the numbers and who is selling what, then grades it. Inside the Ingot repo it files the result here. In any other project it applies what holds up in the strongest form that fits: a failing check first, a CLAUDE.md line last.

A quick test for any tip: advice that comes with a mechanism, admits its costs and matches the official docs is usually sound. Big numbers with no mechanism and no downsides need more digging. A small experiment in your own repo beats any source.

An entry reaches the always-on files only if it's solid, nearly every session needs it, and an eval shows it changes Claude's behaviour.

## Project checklist

What `/ingot:improve` (with no argument) checks a project against. Each line links to its entry.

1. There's one command Claude can run to check its work (tests, types or lint), and CLAUDE.md names it. ([verification](verification.md#give-claude-a-check-it-can-run))
2. CLAUDE.md is short and hand-checked: commands, conventions that differ from the defaults, and gotchas. No folder tours or architecture overviews. ([context](context.md#keep-claudemd-short-and-only-what-claude-cant-find))
3. Rules that must never be broken are hooks, deny rules or checks, not CLAUDE.md lines. ([codebase](codebase.md#put-must-never-rules-in-checks-and-hooks-not-prose))
4. Corrections Claude needed twice are now lint rules or tests whose message says what to do instead. ([codebase](codebase.md#turn-a-repeated-correction-into-a-check))
5. No known workarounds or deprecated patterns are lying around for Claude to copy, or each is marked as such. ([codebase](codebase.md#remove-the-bad-examples-claude-would-copy))
6. Check output is short (failures only), so a test run doesn't flood the context. ([codebase](codebase.md#make-checks-fast-quiet-and-clear))
7. Secrets are denied to Claude's reads, and anything that spends money or touches production needs approval. ([delegation](delegation.md#choose-the-permission-mode-on-purpose))
