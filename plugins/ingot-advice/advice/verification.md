# Verification

The advice repeated most often across official and independent sources: Claude can only stop when its work looks done, unless it has a way to find out whether it is done.

### Give Claude a check it can run
**Grade:** solid. **Why:** without a pass/fail signal Claude stops when the work looks finished, and the user becomes the test suite. With one, it loops on its own: change, run, read the failure, fix. The power user tips call this the single most impactful tip. **Cost:** setup work, and a weak check gives false confidence.
**Do it:** one command for tests, types or lint, named near the top of CLAUDE.md; ask for "run the auth tests and keep going until they pass". **In Ingot:** working rule "Done means verified"; `/ingot:settings tune` finds and runs the real commands.
**Sources:** [Best practices](https://code.claude.com/docs/en/best-practices); [Power user tips](https://support.claude.com/en/articles/14554000-advanced-claude-code-usage-tips); Anthropic, [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) (Dec 2024); Simon Willison, [Designing agentic loops](https://simonwillison.net/2025/Sep/30/designing-agentic-loops/) (Sep 2025); SWE-agent's ablation, where removing lint-on-edit cut the solve rate by 3 points ([Yang et al., 2024](https://arxiv.org/abs/2405.15793)).

### Ask for evidence, not "done"
**Grade:** solid. **Why:** "all tests pass" is a claim; the command and its output are evidence, and faster to read than a re-run. For unattended runs it's the only evidence there is. **Cost:** a little more output per answer.
**Do it:** "show me the command you ran and what it printed", or a screenshot; `/verify` runs the app and looks at it. **In Ingot:** "Done means verified" asks Claude to say what it ran and name what it couldn't verify.
**Sources:** [Best practices](https://code.claude.com/docs/en/best-practices); [Power user tips](https://support.claude.com/en/articles/14554000-advanced-claude-code-usage-tips); Lauren Tan, [All Code Is Slop (Except Mine)](https://ai.engineer/code/2026/talks/lauren-tan) (AI Engineer CODE, Nov 2026), on evidence as the unit of review.

### Run the tests first, and write the failing test before the fix
**Grade:** solid. **Why:** a passing baseline proves the environment works before Claude changes anything. Seeing a new test fail first makes it hard to write a test that can't fail. **Cost:** slower per change; Claude can still write weak tests.
**Do it:** "run the tests first"; for a bug, "write a test that reproduces it, watch it fail, then fix". **In Ingot:** coding category ("a bug fix gets one test that reproduces the bug").
**Sources:** Simon Willison, [First run the tests](https://simonwillison.net/guides/agentic-engineering-patterns/first-run-the-tests/) and [Red/green TDD](https://simonwillison.net/guides/agentic-engineering-patterns/red-green-tdd/) (Feb 2026); [Best practices](https://code.claude.com/docs/en/best-practices).

### Test user-facing work like a user
**Grade:** solid. **Why:** unit tests and curl miss what only shows in a running app. Anthropic's long-running harness found bugs only when an agent drove the live app in a browser. **Cost:** slower; browser tools have blind spots (native dialogs).
**Do it:** the built-in browser or Claude in Chrome, a screenshot next to the mockup, `/run` and `/verify`. **In Ingot:** coding category ("Look at the real result"); `/ingot:build`.
**Sources:** Anthropic, [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) (Nov 2025) and [Harness design for long-running apps](https://www.anthropic.com/engineering/harness-design-long-running-apps) (Mar 2026); Lauren Tan (above).

### Make "done" enforceable on long or unattended runs
**Grade:** plausible (official, single source). **Why:** a Stop hook that exits with code 2 hands its message back to Claude as the reason it can't stop yet, so it keeps working until the check passes. **Cost:** capped at 8 blocks in a row by default; a check that never passes burns turns.
**Do it:** a `Stop` hook running the type check or tests (`... 1>&2 || exit 2`), or `/goal <condition>`. **In Ingot:** on request; coaching mentions `/goal`.
**Sources:** [Best practices](https://code.claude.com/docs/en/best-practices); [Hooks guide](https://code.claude.com/docs/en/hooks-guide).

### Give each deployed project a deploy skill with a check script and gotchas
**Grade:** plausible (the gotchas advice is Anthropic's own experience; the study measured skills in general). **Why:** "deployed" and "working" differ, and a skill keeps the steps, the check and the traps already hit where the next deploy reads them. Anthropic reports that verification skills had the most measurable effect on output quality, and calls the gotchas list a skill's highest-signal part. Across 87 tasks, curated skills raised pass rates from 33.9% to 50.5%, and focused ones beat large bundles. **Cost:** one description per session, and upkeep; a check that reads a cached page passes falsely.
**Do it:** the steps, a script that exits non-zero unless the live version equals the deployed commit, the rollback command, and a Gotchas list that grows only after a real failure. **In Ingot:** on request, or offered by `/ingot:settings tune` when past sessions show repeated deploys.
**Sources:** Anthropic, [How we use skills](https://claude.dev/blog/lessons-from-building-claude-code-how-we-use-skills/) (Jun 2026, opened 2026-12-21) and [Verification loops with skills](https://claude.com/blog/building-verification-loops-in-claude-code-with-skills) (Jul 2026, opened 2026-12-21); Li et al., [SkillsBench](https://arxiv.org/abs/2602.12670) (v4, Jun 2026, abstract opened 2026-12-21).

### Budget for verification
**Grade:** plausible. **Why:** running apps, browsers and reviewers costs far more tokens than writing code. Teams shipping the most agent code report that most of their budget goes to checking it. Cheap checks (lint, types) catch the most per token, so lean on them first. **Cost:** none; it's a planning habit.
**Do it:** fast static checks on every edit, browser and reviewer passes only for risky or user-facing changes. **In Ingot:** coding category runs `/code-review` only for multi-file or risky changes.
**Sources:** Lauren Tan (above; her numbers are self-reported, see [TestSprite's critique](https://www.testsprite.com/blog/lauren-tan-all-code-is-slop-verification-lessons)); Anthropic, [Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps) (full harness about 20x a solo run).
