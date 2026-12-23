# Set Claude up for this project

Aim for the smallest setup that gets Claude right the first time. Removing beats adding.

1. **Type.** Pick one or two from the files, and ask only if it's unclear. Save it as `env.INGOT_CATEGORY` in `.claude/settings.json`.
   - `coding`: apps, sites, scripts · `content`: writing, social, video, design · `agentic`: automations and recurring tasks · `research`: sources, data, reports
2. **How work gets done.** Coding: find the commands to build, test and run, and run the main check once. Anything else: find where inputs and finished work live, and the house style in finished pieces.
3. **CLAUDE.md, 60 lines at most.** Only what Claude can't see for itself: what this is and who it's for, the commands that work, conventions that differ from the usual, known traps. No folder tours. Every rule comes from the project's files or a command you ran. Anything you only inferred stays out of the file: suggest it in the report instead. Edit an existing file rather than replacing it, and keep the user's own rules.
4. **Turn off what it can't use,** in `enabledPlugins` in `.claude/settings.json` (all `@claude-plugins-official` unless named):
   - no code: `pyright-lsp`, `typescript-lsp`, `context7`, `security-guidance`
   - no Python: `pyright-lsp` · no JavaScript or TypeScript: `typescript-lsp` · no web pages: `taste-skill@taste-skill`
5. **Offer up to 2 packs** from [packs.md](packs.md) if they clearly fit. Install only on a yes.
6. **Learn from past sessions,** if there are any: check auto memory, then the user's messages in this project's newest transcripts under `~/.claude/projects/`. Keep a lesson only if it came up twice and nothing covers it. Offer it in the strongest form that fits: a check, a project skill, or a CLAUDE.md line.
7. Create or refresh the empty file `.claude/.ingot-checked`.

Report in a few lines: the type, what changed in CLAUDE.md, what was turned off, and anything that needs a yes. Offer to commit.
