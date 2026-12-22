# Context

Everything Claude has read, said and been told in a session sits in its context window, and every request resends it. Accuracy drops as the window fills, even on simple tasks, and the middle of a long context is recalled worst. The current official docs say 1M-token windows and auto-compaction make aggressive context management mostly unnecessary, but `/clear` between tasks still pays off in quality and cost. By default, current models with a 1M window compact near 400K tokens (about 367K in practice); `/autocompact` changes that ([Model configuration](https://code.claude.com/docs/en/model-config) (opened 2026-12-21)).

### Clear between unrelated tasks
**Grade:** solid. **Why:** stale context is paid for on every turn and crowds out what matters now. Context degradation is replicated across many models (Chroma tested 18). **Cost:** you lose the history; name the session first to come back to it.
**Do it:** `/clear` (or a new session) when the task changes; `/rename` then `claude --resume <name>` to return. **In Ingot:** coaching (`/clear` on a switch of task).
**Sources:** [Best practices](https://code.claude.com/docs/en/best-practices); [Manage costs](https://code.claude.com/docs/en/costs); Hong et al. (Chroma), [Context rot](https://www.trychroma.com/research/context-rot) (Jul 2025); Liu et al., [Lost in the middle](https://aclanthology.org/2024.tacl-1.9/) (TACL 2024).

### After two failed corrections, restart with a better prompt
**Grade:** solid. **Why:** failed attempts stay in context and anchor what comes next; a fresh start with what you learned beats a third correction. **Cost:** redoing some work.
**Do it:** Esc as soon as it drifts; `/rewind` to undo the edits; then `/clear` and restate the task with the lesson. **In Ingot:** coaching (`/clear` after the same correction twice); working rule "Don't get stuck".
**Sources:** [Best practices](https://code.claude.com/docs/en/best-practices); HumanLayer, [Advanced context engineering for coding agents](https://github.com/humanlayer/advanced-context-engineering-for-coding-agents/blob/main/ace-fca.md); Geoffrey Huntley, [Ralph](https://ghuntley.com/ralph/) (Jul 2025).

### Keep CLAUDE.md short, and only what Claude can't find
**Grade:** solid. **Why:** every line costs attention on every task, and compliance falls as instructions pile up (in July 2025, the best models followed only 68% of 500 simultaneous instructions). A controlled study found context files gave no reliable gain and raised cost by over 20%; LLM-generated files lowered success slightly (by 0.5 and 2% on its two benchmarks, not statistically significant), and repository overviews didn't help. What did get followed were instructions for non-standard practices. **Cost:** too little, and Claude rediscovers the same gotchas each session.
**Do it:** keep the commands, conventions that differ from the defaults, misleading code to avoid, and anything corrected twice. Cut folder tours, architecture overviews and anything Claude would find by reading. Don't keep `/init` output unedited. The docs set 200 lines as the ceiling; Ingot aims for 60. **In Ingot:** `/ingot:specialize` and `/ingot:update`.
**Sources:** [Best practices](https://code.claude.com/docs/en/best-practices); [Memory](https://code.claude.com/docs/en/memory); Gloaguen et al. (ETH Zurich), [Evaluating AGENTS.md](https://arxiv.org/abs/2602.11988) (v3, Sep 2026, opened 2026-12-21); Jaroslawicz et al., [How many instructions can LLMs follow at once?](https://arxiv.org/abs/2507.11538) (Jul 2025, opened 2026-12-21).

### Don't shout in instructions
**Grade:** solid (official). **Why:** current models follow instructions closely; IMPORTANT and capitals make Claude over-apply a rule. If a line needs emphasis to work, it belongs in a hook or check. **Cost:** none.
**Do it:** plain sentences with the reason; move must-never rules to hooks. **In Ingot:** Ingot's own rules use plain wording.
**Sources:** [Best practices](https://code.claude.com/docs/en/best-practices) ("What you can stop doing").

### Compact with a focus, and keep hard rules out of chat
**Grade:** solid. **Why:** compaction is lossy: on one benchmark the first summary dropped about a third of a task's anti-cheating rules, and in real sessions "how to work" instructions were dropped about 6 times more often than "what to build". Project-root CLAUDE.md, auto memory and the plan are reloaded after compaction; instructions given only in chat are not. **Cost:** `/compact` is cheap while the prompt cache is warm, but after a long break it re-reads the whole history uncached; `/clear` costs nothing.
**Do it:** `/compact keep the API changes and test commands`; a "Compact instructions" section in CLAUDE.md; anything that must survive goes in CLAUDE.md or a hook. **In Ingot:** Ingot's hook re-injects its rules after every compaction; coaching suggests `/compact <what to keep>`.
**Sources:** [Context window](https://code.claude.com/docs/en/context-window) ("What survives compaction", opened 2026-12-21); [Prompt caching](https://code.claude.com/docs/en/prompt-caching) (opened 2026-12-21); [Manage costs](https://code.claude.com/docs/en/costs); Salle et al., [Benchmarks Are Surprisingly Compaction-Friendly](https://arxiv.org/abs/2610.31778) (v2, Nov 2026, opened 2026-12-21; on [OpenReview](https://openreview.net/forum?id=Pgh3sGyW8M) as "Does Compaction Really Matter?", accepted at ICLR 2027).

### Load rules and procedures only when they're needed
**Grade:** solid (official). **Why:** path-scoped rules load only when Claude touches matching files, and a skill costs only its one-line description until it's used, so a long runbook doesn't tax unrelated work. `@imports` don't save anything. **Cost:** after compaction a path-scoped rule is gone until a matching file is touched again; skill triggering depends on a good description.
**Do it:** `.claude/rules/api.md` with `paths:`; procedures in `.claude/skills/<name>/SKILL.md` (under 500 lines), with `disable-model-invocation: true` on anything with side effects such as deploys. **In Ingot:** packs and project skills from `/ingot:specialize`; category rules load only for their category.
**Sources:** [Best practices](https://code.claude.com/docs/en/best-practices); [Memory](https://code.claude.com/docs/en/memory); [Skills](https://code.claude.com/docs/en/skills); [Context window](https://code.claude.com/docs/en/context-window) (opened 2026-12-21); Anthropic, [Agent Skills](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills) (Oct 2025).

### Keep state in files for work that spans sessions
**Grade:** solid. **Why:** a new session remembers nothing. A progress file, a feature list and small commits let the next session pick up cleanly, and stop agents declaring victory early. **Cost:** a little overhead each session; a locked feature list can't fix a bad definition.
**Do it:** a `NOTES.md` or progress file named in CLAUDE.md, a commit per finished piece, `/rename` and `--resume`. **In Ingot:** on request.
**Sources:** Anthropic, [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) (Nov 2025) and [Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) (Sep 2025); HumanLayer (above).

### Keep the tool list small, and prefer CLIs
**Grade:** solid. **Why:** each connected MCP server adds tool names and instructions to context, and overlapping tools confuse tool choice. CLIs like `gh` add nothing until used, and models already know them. **Cost:** CLIs are less structured for some services.
**Do it:** `/mcp` to switch off unused servers, `/context` to see what's loaded, `gh` or `aws` through the shell. **In Ingot:** `/ingot:specialize` turns off plugins a project doesn't use; agentic category prefers a CLI or API over a browser.
**Sources:** [Best practices](https://code.claude.com/docs/en/best-practices); [Manage costs](https://code.claude.com/docs/en/costs); Armin Ronacher, [Agentic coding recommendations](https://lucumr.pocoo.org/2025/6/12/agentic-coding/) (Jun 2025); Simon Willison, [Designing agentic loops](https://simonwillison.net/2025/Sep/30/designing-agentic-loops/) (Sep 2025).
