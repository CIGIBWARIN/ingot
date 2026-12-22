# Planning and prompting

### Plan before non-trivial changes, and review the plan
**Grade:** solid. **Why:** a wrong direction caught in a plan costs a minute; caught in code it costs hundreds of lines. In 21,120 controlled agent runs, a clear plan improved success and reminders of the plan cut deviations. But a poor plan did worse than no plan, so the plan needs a real review. **Cost:** an extra turn; not worth it for small edits.
**Do it:** plan mode (Shift+Tab, `/plan`), read the plan, fix or discard it, then build. Re-plan rather than patch when the work goes wrong midway. **In Ingot:** coaching (plan first on a big or unclear task); working rule "Big tasks get an expert's setup".
**Sources:** [Best practices](https://code.claude.com/docs/en/best-practices); [Manage costs](https://code.claude.com/docs/en/costs); Liu et al., [plan study on SWE-bench](https://arxiv.org/abs/2604.12147) (2026); HumanLayer, [Advanced context engineering](https://github.com/humanlayer/advanced-context-engineering-for-coding-agents/blob/main/ace-fca.md) (research, plan, implement); Every, [Compound engineering](https://every.to/chain-of-thought/compound-engineering-how-every-codes-with-agents) (Dec 2025).

### For a big feature, get interviewed, then build from a spec in a fresh session
**Grade:** solid (official, plus Anthropic's harness work). **Why:** Claude's questions surface decisions you hadn't made, and a written spec gives a clean context a definition of done that a reviewer can check against. **Cost:** time up front.
**Do it:** "Interview me until you could write the spec, then write it to SPEC.md", then `/clear` and build from SPEC.md. **In Ingot:** `/ingot:kickoff` asks what you're making first.
**Sources:** [Best practices](https://code.claude.com/docs/en/best-practices); Anthropic, [Harness design for long-running apps](https://www.anthropic.com/engineering/harness-design-long-running-apps) (Mar 2026).

### Be specific: the file, the symptom, what fixed looks like, the pattern to follow
**Grade:** solid (official). **Why:** it supplies what Claude can't infer, and spares it a broad search. **Cost:** more typing; vague prompts are fine for exploring.
**Do it:** `@file` references, pasted screenshots and error text, "follow the pattern in X". **In Ingot:** coaching (ask for the exact error or a screenshot; `@` for files).
**Sources:** [Best practices](https://code.claude.com/docs/en/best-practices); [Manage costs](https://code.claude.com/docs/en/costs).

### Treat an example as a kind, not as the job
**Grade:** plausible. **Why:** Claude follows examples closely, in prompts as in code, so an example given to illustrate a category can swallow most of the effort. Naming the general kind first keeps the work on the category. **Cost:** one extra line; when the example really is the target, say so. **Origin:** suggested by an Ingot user from their own experience. It's consistent with the precedent study and the official note that current models follow instructions literally, but not tested directly.
**Do it:** when giving examples, say what they're examples of; when receiving them, name the kind in one line, then work on that. **In Ingot:** working rule "An example shows a kind, not the job".
**Sources:** Zhu et al., [Precedent or Intent?](https://arxiv.org/abs/2610.38244) (Oct 2026); [Best practices](https://code.claude.com/docs/en/best-practices).

### Match the model and effort to the task
**Grade:** solid (official). **Why:** effort is now the main thinking control, and it replaces phrases like "think hard". The highest setting tends to overthink ordinary work. Cheaper models handle routine edits and simple helper agents. Choose the model at the start of a task: each model has its own prompt cache, so switching mid-session re-reads the whole conversation uncached. Changing effort keeps the cache on Fable 5.1, Opus 5.5, Sonnet 5.5, Haiku 5.5 and later (with a subscription or API key); on older models it doesn't. **Cost:** higher effort is slower and uses more of your limit.
**Do it:** `/effort` (medium by default, higher for edge-case-heavy bugs, max for hard unattended problems), `/model` at the start or after `/clear`, `ultrathink` for one prompt. **In Ingot:** coaching (pick the model up front, change effort mid-task).
**Sources:** [Best practices](https://code.claude.com/docs/en/best-practices); [Prompt caching](https://code.claude.com/docs/en/prompt-caching) (opened 2026-12-21); [Manage costs](https://code.claude.com/docs/en/costs); [Power user tips](https://support.claude.com/en/articles/14554000-advanced-claude-code-usage-tips) (which leans higher than the best-practices page; the latter is newer).

### Start simple, and add structure only for failures you've seen
**Grade:** solid. **Why:** every rule, hook and harness step encodes an assumption about what the model can't do, and those assumptions go stale with each model. Anthropic removed parts of its own harness when newer models stopped needing them. **Cost:** you'll hit a few failures a heavier setup would have caught.
**Do it:** a minimal CLAUDE.md first; add a line or check per observed failure; every few months try `claude --safe-mode` and keep only what still helps. **In Ingot:** Ingot's whole design; `/maintain` demotes rules that stop earning their place.
**Sources:** Anthropic, [Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) (Sep 2025), [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) (Dec 2024) and [Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps) (Mar 2026); [Best practices](https://code.claude.com/docs/en/best-practices).
