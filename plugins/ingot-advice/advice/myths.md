# Myths, and what the productivity studies say

Popular advice that the evidence doesn't support, kept so it isn't re-added without new evidence.

| Claim | Grade | What the evidence says |
|---|---|---|
| "Let Claude generate a detailed CLAUDE.md with `/init` and keep it" | contradicted | Generated context files lowered success slightly (not significantly) and cost over 20% more ([Gloaguen et al., v3](https://arxiv.org/abs/2602.11988), opened 2026-12-21). The docs say to edit `/init` output down. |
| "Describe the architecture and folder layout in CLAUDE.md" | contradicted | Repository overviews didn't help ([Gloaguen et al.](https://arxiv.org/abs/2602.11988)); the docs list them as unnecessary because Claude reads the repo ([Best practices](https://code.claude.com/docs/en/best-practices)). |
| "More rules make Claude more reliable" | contradicted | Compliance falls as instructions pile up ([IFScale](https://arxiv.org/abs/2507.11538)); the docs say long files lose lines. No study gives an ideal length. |
| "Write IMPORTANT or use capitals so Claude listens" | contradicted | The docs call it obsolete; it makes Claude over-apply the rule ([Best practices](https://code.claude.com/docs/en/best-practices)). |
| "Say 'think hard' or 'don't be lazy'" | contradicted | Effort is the control now; nagging lines are called counterproductive ([Best practices](https://code.claude.com/docs/en/best-practices)). |
| "Compaction keeps what matters" | contradicted | On one benchmark the first summary dropped about a third of a task's anti-cheating rules ([Salle et al.](https://arxiv.org/abs/2610.31778), opened 2026-12-21). |
| "Any plan beats no plan" | contradicted | A poor plan did worse than none ([Liu et al.](https://arxiv.org/abs/2604.12147)). |
| "Examples always beat rules" | contradicted, in part | Examples win by default; a written rule wins where new intent conflicts with old code ([Zhu et al.](https://arxiv.org/abs/2610.38244)). |
| "Make Claude state facts before each file edit and it does better work" | unproven | One plugin's own 336 billed trials did not establish a benefit, while the gate cost 35 to 45% more turns and spend; a pre-registered run was not significant ([ECC's evaluation](https://github.com/affaan-m/ECC/blob/main/docs/gateguard/question-effectiveness.md), opened 2026-12-21). |
| "Delegate to subagents to get a better answer" | contradicted | They isolate context and add parallelism at a token cost; they don't add intelligence ([Best practices](https://code.claude.com/docs/en/best-practices)). |
| "Swarms of agents writing code in parallel scale" | unproven | Even multi-agent vendors say parallel writers conflict ([Cognition, 2026](https://cognition.com/blog/multi-agents-working)). |
| "Keep context under 40 to 60%" | unproven | A useful heuristic from practitioners, with no controlled data; the docs now say big windows and auto-compaction make this mostly unnecessary. |
| "Team X ships N thousand agent PRs, so you can too" | unproven | Self-reported numbers after months of groundwork on one codebase ([critique](https://www.testsprite.com/blog/lauren-tan-all-code-is-slop-verification-lessons)). The mechanisms behind them hold up; the volume doesn't transfer. |

## Productivity

- **METR's randomized trial** (early 2025) found experienced open-source developers took 19% longer with AI on their own repos, while believing they were faster ([METR, Jul 2025](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/)). Its February 2026 follow-up called its own new data an unreliable signal, because developers refused to work without AI; it thinks the real speedup is probably larger now ([METR, Feb 2026](https://metr.org/blog/2026-02-24-uplift-update/)).
- **DORA 2025** found AI adoption now goes with higher throughput but also more delivery instability, and that strong tests, version control and fast feedback decide whether AI helps ([DORA 2025](https://dora.dev/dora-report-2025/)).
- **GitClear** measured falling refactoring and rising copy-pasted code since 2021 ([2025 report](https://www.gitclear.com/ai_assistant_code_quality_2025_research)). It's observational, doesn't separate agents from other causes, and GitClear sells code analytics.

**What to do with this:** treat speed claims, including your own sense of speed, as unproven. Measure what you can (time to ship, rework, bugs found later), and spend on tests and review, since stability is where the data shows AI hurting.
