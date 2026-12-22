---
name: maintain
description: Maintainer review for the Ingot repo. It checks upstream changes in the third-party plugins and ECC, new Claude Code built-ins that make parts of this repo redundant, context cost, and new resources worth adding. Proposes changes, applies the approved ones, validates, then asks before committing.
disable-model-invocation: true
---

# Maintain Ingot

Goal: one install that keeps Claude Code at its best for coding, content, agentic and research work, with nothing always-on that doesn't earn its context cost.

## What may go in

- Generic: it works for any user, with no personal examples or lists. Checklists come from sourced research, not from one video or post.
- Free, no required account, reversible, and working on Windows, macOS and Linux.
- Lightly tuned for ADHD: short replies, few settings, quick to pick up, and only the code comments a reader can't do without.
- Third-party plugins are wrapped, not rewritten. Big tools install once per computer.

## Already built into Claude Code

Prefer the built-in. Checked against the [commands reference](https://code.claude.com/docs/en/commands) on 2026-12-21; step 3 rechecks it.

| Need | Built in | What Ingot adds, if anything |
|---|---|---|
| Plan before building | plan mode, `/plan` | a tip |
| Review changes | `/code-review`, `/security-review`, `/simplify` | when to run them |
| See it work | `/run`, `/verify` | `/ingot:build` for a fixed target |
| Repeat or schedule | `/loop`, `/schedule`, `/goal` | nothing |
| Parallel work | subagents, worktrees (`claude -w`), `/batch` | briefs and result checks and lists worked through one at a time (`/ingot:delegate`) |
| Memory and long sessions | auto memory, `/compact`, `/resume`, `/rewind` | what a summary must keep, and rules plus repo state re-added after it |
| Setup health | `/doctor`, `/context`, `/usage`, `/insights`, `/hooks`, `/skills` | the spring-clean in `/ingot:update` |
| Permission prompts | permission rules, auto mode, `/fewer-permission-prompts` | the guard hook, for commands inside chains and `ssh` |
| Project instructions | `/init` | a shorter CLAUDE.md (`/ingot:settings tune`) |
| Where the work stands | none across several repos | `/ingot:start` |

## Review

1. **Third-party plugins** (`marketplaces.txt`): for each GitHub repo, read the commits since the last review (`gh api repos/<owner>/<repo>/commits?since=<date>`).
   - Read any changes to hooks, scripts or MCP config, since that code runs on users' machines.
   - Flag new network calls, account requirements or paid tiers.
   - Recommend keeping, bumping the pin or dropping each one.
   - **Before moving a pin,** run `node evals/run.mjs <marketplace> --ref <new tag>`. Bump the tag in `marketplaces.txt` only if it passes, and say what changed in the scores.
   - **Cases that need a shell** (`claude-video`, and the `ingot` cases with a `scaffold_script` or a shell tool, which `evals/run.mjs` lists as skipped) can't run on native Windows. On this PC, run them in the signed-in WSL sandbox: `wsl -d ingot-evals -- bash -lc "cd ~/ingot && git pull -q && node evals/run.mjs claude-video ingot"`.
2. **ECC upstream:** compare `plugins/ingot/ecc-commit.txt` against `affaan-m/ECC` HEAD for `silent-failure-hunter.md`.
   - Port only real fixes.
   - Update `ecc-commit.txt` if you do.
3. **Claude Code built-ins:** read the changelog since the last review (https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md).
   - If a built-in now does what one of our rules, tips or skills does, propose removing ours.
   - Update the table above.
   - If a built-in is worth pointing users to, propose a coach line or a spinner tip in `settings.json`.
4. **Context cost:**
   - Run `claude plugin details <id>` for each plugin in `plugins.txt`.
   - Measure the hook-injected text: `plugins/ingot-advice/rules.md`, `coach/*.md`, `style/*.md` and `categories/*.md`.
   - Model notes (`plugins/ingot-advice/models/`): each goes only to the version in its heading, and `node evals/check.mjs` prints those versions. For a newer model, read its prompting guide and rewrite or drop the note.
   - Propose trimming anything heavy that doesn't earn its place. Rules should state judgement, not long checklists.
   - **A case that passes equally without Ingot is not a reason to trim its rule or hook.** The case may be too easy, and short eval prompts can't reproduce long, messy sessions. Trim only on other evidence (it causes harm, contradicts another rule or is never relevant), and ask first.
5. **Resources:** look at the official marketplace and popular community skills for free options with no account requirement that clearly beat something here.
   - Core is only for things nearly every session uses. Niche items go in `plugins/ingot/skills/settings/packs.md`.
   - Check that every pack in `packs.md` still installs.
6. **Advice library** (`plugins/ingot-advice/advice/`):
   - Re-read the official sources it cites (Claude Code best practices and docs, Anthropic's engineering posts) for changes since the date at the top of `README.md`. Update entries that changed and set the date.
   - Search for new well-regarded advice and studies since then, and vet each with `/ingot:improve` (it grades and files them).
   - Propose promoting an entry to the always-on files only if it's **solid**, nearly every session needs it, and an eval shows it changes behaviour. Give its token cost. Demote always-on lines whose entry was downgraded.
7. **Check reference:** open `plugins/ingot/skills/check/reference.md`. Re-check each row against its source link, update anything that changed (thresholds, dates, new rules), and set the date at the top. Never change a rule without a source.
8. **Apply and validate:** show the proposed changes as a list and apply the ones approved.
   - Run `claude plugin validate .`.
   - Test the hooks by piping sample JSON into `node plugins/ingot-advice/hooks/*.mjs`.
   - Run `node --check setup.mjs`.
   - If rules, coaching or skills changed, run `node evals/run.mjs ingot`.
   - Never run the real installers on the maintainer's computer to test: a redirected home doesn't contain `winget` or `npm install -g`. For test installs of the plugins alone, use a throwaway home: point `USERPROFILE` and `HOME` at a short temp folder (Windows stops at 260 characters) and `CLAUDE_CONFIG_DIR` at its `.claude`.
   - To try uncommitted eval cases in the WSL sandbox, copy the repo to `/tmp` there first.
   - arm64 Mac jobs stuck in the GitHub queue are a runner shortage, not an Ingot bug.
   - Commit and push only when the user says so. Pushing `main` reaches no users.
9. **Release:** when `node evals/check.mjs`, the GitHub check and the affected evals pass, and the user says to release, run `git push origin main:stable`. Users get it the next time they run the install line or `/ingot:update`.
