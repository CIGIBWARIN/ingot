# Delegation, parallel work and unattended runs

### Use subagents for noisy reading, parallel work and review, not for better answers
**Grade:** solid. **Why:** a subagent keeps its long output (searches, logs, file reads) in its own context and returns only a summary. It doesn't make the answer smarter, and one that starts cold can be slower than doing the work inline. Agents use about 4 times the tokens of a chat, and multi-agent systems about 15 times. **Cost:** tokens and usage limits; summaries lose nuance; many reports still fill the main context.
**Do it:** a helper with `model: haiku` for searches (the built-in Explore agent runs on your session's model, or on Opus when that is Fable on a subscription), a short summary as its output, `/usage` to see what helpers cost. **In Ingot:** helper agents get Ingot's short subagent rules; `/ingot:delegate`.
**Sources:** [Best practices](https://code.claude.com/docs/en/best-practices) (which drops older advice to use subagents to protect context); [Subagents](https://code.claude.com/docs/en/sub-agents) (opened 2026-12-21); Anthropic, [Multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) (Jun 2025); HumanLayer, [Advanced context engineering](https://github.com/humanlayer/advanced-context-engineering-for-coding-agents/blob/main/ace-fca.md).

### Keep one writer; use other agents to read and review
**Grade:** solid. **Why:** parallel agents writing the same code make conflicting hidden decisions. Multi-agent setups work where writes stay single-threaded, such as a reviewer with a fresh context that isn't anchored to the author's reasoning (agents tend to praise their own work). **Cost:** a reviewer told to find problems always finds something, so scope it to correctness against the spec.
**Do it:** `/code-review`, a read-only reviewer agent (`tools: Read, Grep, Glob`), or a second session reviewing the diff against SPEC.md, skipping style. **In Ingot:** coding category runs `/code-review` before calling a risky change done.
**Sources:** Cognition, [Don't build multi-agents](https://cognition.com/blog/dont-build-multi-agents) (Jun 2025) and [Multi-agents working](https://cognition.com/blog/multi-agents-working) (Apr 2026); Anthropic, [Multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) (most coding is a poor fit) and [Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps) (Mar 2026); [Best practices](https://code.claude.com/docs/en/best-practices).

### Run independent tasks in parallel, each in its own worktree
**Grade:** solid (official) for independent work. **Why:** separate checkouts keep edits from colliding and make rollback easy. **Cost:** tokens and review load; worktrees lack gitignored files, dependencies and separate ports or databases.
**Do it:** `claude -w <name>`, `.worktreeinclude` for `.env` files, `/batch` for many mechanical units, 3 to 5 sessions at most. **In Ingot:** working rule (a worktree when the checkout is busy); `/ingot:delegate`.
**Sources:** [Best practices](https://code.claude.com/docs/en/best-practices); [Power user tips](https://support.claude.com/en/articles/14554000-advanced-claude-code-usage-tips); Armin Ronacher, [Agentic coding recommendations](https://lucumr.pocoo.org/2025/6/12/agentic-coding/) (Jun 2025, shared state).

### Brief a helper like a contractor
**Grade:** solid. **Why:** vague briefs caused duplicate work and gaps in Anthropic's research system. A helper starts with none of your context. **Cost:** longer briefs.
**Do it:** the objective, what's in and out of scope, the output format, the tools and sources, and how done is checked; big outputs written to files and passed back by path. **In Ingot:** `/ingot:delegate`.
**Sources:** Anthropic, [Multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) (Jun 2025).

### Choose the permission mode on purpose
**Grade:** solid. **Why:** approving every prompt trains blind approvals, and skipping permissions is safe only in a throwaway container. Auto mode's classifier can be wrong, so "never" rules belong in deny rules, which hold in every mode. **Cost:** some setup.
**Do it:** auto mode or a narrow allowlist, `permissions.deny` for secrets, `/sandbox` for OS-level limits, test keys and a spending cap for anything that costs money. **In Ingot:** agentic category (preview and confirm anything that touches the outside world).
**Sources:** [Best practices](https://code.claude.com/docs/en/best-practices); [Power user tips](https://support.claude.com/en/articles/14554000-advanced-claude-code-usage-tips); Simon Willison, [Designing agentic loops](https://simonwillison.net/2025/Sep/30/designing-agentic-loops/) (Sep 2025).

### Before leaving a run unattended, settle five things
**Grade:** solid (official). **Why:** nobody corrects a wrong assumption overnight. **Cost:** a few minutes up front.
**Do it:** what done looks like, how it checks itself, what it may touch, what stops it (`--max-turns`, `--max-budget-usd`), and who approves the result. Try it on 3 files before the whole set; protect `main` with a branch rule. **In Ingot:** working rule (never push, deploy or merge without an OK); agentic category.
**Sources:** [Best practices](https://code.claude.com/docs/en/best-practices).

### Hand Claude the easy wins in the background
**Grade:** plausible (single source). **Why:** low-risk tasks cost little when they fail, and idle time becomes output. **Cost:** reviews pile up.
**Do it:** queue small, well-defined tasks in a background session or at the end of the day; check them when you choose. **In Ingot:** on request.
**Sources:** Mitchell Hashimoto, [My AI adoption journey](https://mitchellh.com/writing/my-ai-adoption-journey) (Feb 2026).
