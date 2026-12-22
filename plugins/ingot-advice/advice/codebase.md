# The codebase is the strongest prompt

Claude reads far more of the code than of CLAUDE.md, and it copies what it reads. Where to put a correction matters as much as what it says. Lauren Tan's "trust pyramid" orders the places from strongest to weakest: the code's design, then static checks (lint, types, tests), then verification, then prose rules, then human review.

### Expect Claude to copy what's nearby
**Grade:** solid. **Why:** in a controlled study of 5,625 runs across four coding agents, agents followed the repository's existing pattern over their own default in 359 of 360 trials. Placement mattered most: three similar files next to the change gave 96% adoption, while files elsewhere gave 4%. **Cost:** none; it's how the tools behave.
**Do it:** keep the code nearest to where Claude will work clean; point to a good example by path ("follow `src/api/users.ts`"). **In Ingot:** coding category (check a pattern is worth spreading before copying it).
**Sources:** Zhu et al., [Precedent or Intent?](https://arxiv.org/abs/2610.38244) (Oct 2026 preprint); Lauren Tan, [All Code Is Slop (Except Mine)](https://ai.engineer/code/2026/talks/lauren-tan) (Nov 2026); [Best practices](https://code.claude.com/docs/en/best-practices) (name the pattern to follow).

### Turn a repeated correction into a check
**Grade:** solid. **Why:** Claude can skip a prose rule, but not a lint rule, type or test that fails at the moment of the mistake, and a good error message tells it what to do instead. The official docs say the same: when you keep adding emphasis to a CLAUDE.md line, move it into a hook. **Cost:** tooling work up front; Tan reports six months of groundwork before her volume.
**Do it:** the second time you correct the same kind of mistake, ask Claude to "turn this into a lint rule (or test) whose error says what to do instead, and fix the existing copies". **In Ingot:** coaching (offered after the same correction twice); `/ingot:improve` applies advice in this form first.
**Sources:** Lauren Tan (above); Mitchell Hashimoto, [My AI adoption journey](https://mitchellh.com/writing/my-ai-adoption-journey) (Feb 2026, "engineer the harness"); [Best practices](https://code.claude.com/docs/en/best-practices); Every, [Compound engineering](https://every.to/chain-of-thought/compound-engineering-how-every-codes-with-agents) (Dec 2025).

### Remove the bad examples Claude would copy
**Grade:** plausible. **Why:** a workaround left in the code, plus the comment justifying it, reads as the house way of doing things, so the next session repeats it. Tan's example: agents kept reaching for imperative timers, and the comments justifying them spread the pattern. **Cost:** cleanup time, and a risk of deleting comments that explain real constraints.
**Do it:** list the copies of a pattern you've just corrected and fix or delete them; mark legacy code that must stay ("src/legacy/ is live, don't copy it"). **In Ingot:** `/ingot:cleanup`; `/ingot:improve`.
**Sources:** [Lauren Tan's talk](https://ai.engineer/code/2026/talks/lauren-tan) (her anecdote, opened 2026-12-21; a "183 copies" figure cited here before is not on that page); Armin Ronacher, [Agentic coding recommendations](https://lucumr.pocoo.org/2025/6/12/agentic-coding/) (Jun 2025, stale comments mislead later changes); [Best practices](https://code.claude.com/docs/en/best-practices) (flag misleading code in CLAUDE.md).

### Write a rule only where Claude should break from the existing code
**Grade:** plausible. **Why:** examples win by default, but when new intent conflicts with old code, an explicit written rule beat examples alone (59 of 60 versus 38 of 60), and a rule loaded by the harness lifted real-repo success from 0 of 120 to 117 of 120. So rules earn their place exactly where the code points the wrong way. **Cost:** one more line to maintain.
**Do it:** a short CLAUDE.md or `.claude/rules/` line naming the old pattern and the new one, with the reason. **In Ingot:** `/ingot:settings tune` keeps only conventions that differ from what the code shows.
**Sources:** Zhu et al., [Precedent or Intent?](https://arxiv.org/abs/2610.38244) (Oct 2026 preprint).

### Put must-never rules in checks and hooks, not prose
**Grade:** solid. **Why:** CLAUDE.md is context that the model weighs; hooks and permission deny rules run in the harness every time, in every mode. Compaction also drops "how to work" rules more often than "what to build" facts. **Cost:** each hook can misfire and needs upkeep; don't hook mere preferences (the docs call a large hook set a smell).
**Do it:** `permissions.deny` for `Read(./.env)`; a `PreToolUse` hook that blocks edits to `migrations/`; a `PostToolUse` hook that runs the formatter. **In Ingot:** Ingot re-injects its own rules after every compaction through its `SessionStart` hook.
**Sources:** [Best practices](https://code.claude.com/docs/en/best-practices); [Memory](https://code.claude.com/docs/en/memory); [Hooks guide](https://code.claude.com/docs/en/hooks-guide); Salle et al., [Benchmarks Are Surprisingly Compaction-Friendly](https://arxiv.org/abs/2610.31778) (v2, Nov 2026, opened 2026-12-21; on [OpenReview](https://openreview.net/forum?id=Pgh3sGyW8M) as "Does Compaction Really Matter?", accepted at ICLR 2027).

### Test a hook with the shell that will run it, Windows included
**Grade:** solid. **Why:** most hook failures don't block anything, so a broken hook looks like a quiet one. On Windows, hook commands run in Git Bash, or in PowerShell when Git Bash isn't installed, and quoting and backslashes behave differently there. One popular plugin shipped hooks that all failed with a syntax error on native Windows. **Cost:** a test that runs the shipped command string, and a Windows machine or CI runner.
**Do it:** test the command exactly as `hooks.json` writes it, from a path with spaces, in each shell; or use exec form (`args`), which needs no shell. **In Ingot:** `node evals/check.mjs` does this for every Ingot hook.
**Sources:** [Hooks reference](https://code.claude.com/docs/en/hooks) (opened 2026-12-21); [ECC issue 3746](https://github.com/affaan-m/ECC/issues/3746) (Oct 2026, opened 2026-12-21).

### Make checks fast, quiet and clear
**Grade:** solid. **Why:** slow builds stall the loop, and a 10,000-line test log costs tens of thousands of tokens when the failures fit in a hundred. Error messages that say what went wrong let Claude recover without guessing. **Cost:** tooling work.
**Do it:** a quiet test mode that prints failures only; a `PreToolUse` hook that trims long output; logs written to a file Claude can read, with adjustable verbosity. **In Ingot:** on request.
**Sources:** [Manage costs](https://code.claude.com/docs/en/costs) (hooks that filter output); Armin Ronacher (above); Geoffrey Huntley, [Ralph](https://ghuntley.com/ralph/) (Jul 2025, fast backpressure); Anthropic, [Writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents) (Sep 2025).

### Restrict risky APIs and enforce boundaries mechanically
**Grade:** plausible. **Why:** banning a whole class of change (a risky framework API, an import across a layer boundary) removes a recurring review job for good. **Cost:** up-front design and wrappers; the specific bans depend on the stack (Tan limits React's `useEffect` to framework code).
**Do it:** lint rules for forbidden imports and APIs, with a message naming the allowed alternative. **In Ingot:** on request.
**Sources:** Lauren Tan, [All Code Is Slop (Except Mine)](https://ai.engineer/code/2026/talks/lauren-tan); Armin Ronacher, [Agentic coding recommendations](https://lucumr.pocoo.org/2025/6/12/agentic-coding/).

### Prefer simple, explicit code
**Grade:** plausible (single source). **Why:** plain functions, plain SQL and stable, popular dependencies are easier for Claude to read and imitate correctly, and better covered by its training. **Cost:** some boilerplate.
**Do it:** choose the boring option when two work equally. **In Ingot:** working rule "Simplest thing that fully works".
**Sources:** Armin Ronacher, [Agentic coding recommendations](https://lucumr.pocoo.org/2025/6/12/agentic-coding/) (Jun 2025).
