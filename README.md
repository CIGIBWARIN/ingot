# Ingot

**The densest setup for [Claude Code](https://claude.com/claude-code): the most capability in the least context.** One install puts Claude Code at its best for coding, content, agentic and research work. The best advice for working with Claude Code is spread across docs, videos and repos. Ingot applies it for you: Claude plans before big changes, checks its work before calling it done, skips slop, watches videos, writes like a person, and coaches you as you go. Then it adapts itself to each project. You don't pick tools or learn setup.

Ingot comes in two parts, set up by one installer:

- **Advice** (`ingot-advice`): what Claude follows in every session without being asked. Short working rules, category rules, coaching and a reply style, each distilled from a [sourced advice library](plugins/ingot-advice/advice/README.md) that grades every piece of advice by its evidence.
- **Skills** (`ingot`): the `/ingot:*` commands you call by name to start, tune, clean up, check and ship a project.

## Get started

Ingot is turned on **per project**: you run the install line inside each project folder. The big shared tools (Node.js, Python, Git, ffmpeg and the plugin downloads) are installed once per PC and reused, so the second project takes seconds. Ingot works in both the terminal and the Claude desktop app.

1. **Open a normal terminal in your project folder.** You don't need admin. For a new project, make an empty folder first.
   - **Windows:** open the folder in File Explorer, right-click an empty spot, and choose "Open in Terminal". Don't pick "Run as administrator".
   - **Mac:** open Terminal, type `cd ` (with a space), drag the folder into the window, and press Enter.
   - **Desktop app:** open the folder in the Code tab, then open its terminal pane with Ctrl+` (backtick).
2. **Paste the line for your system and press Enter.** It installs anything that's missing.

   **Windows:**
   ```
   irm https://raw.githubusercontent.com/CIGIBWARIN/ingot/stable/install.ps1 | iex
   ```
   **macOS / Linux:**
   ```
   curl -fsSL https://raw.githubusercontent.com/CIGIBWARIN/ingot/stable/install.sh | bash
   ```
   - **Windows** may show a permission prompt if it needs to install Git or Node.js. Click Yes.
   - **Mac / Linux** may ask for your password if something has to be installed for all users (on Linux: system packages such as Git, Python or ffmpeg). Don't put `sudo` in front of the line, because that would set Ingot up for the admin account instead of you.
   - **Mac:** Python and ffmpeg come from [Homebrew](https://brew.sh) if you have it, otherwise from [conda-forge](https://conda-forge.org) into your user folder.
   - **Linux:** Python and ffmpeg come from your package manager, or from [conda-forge](https://conda-forge.org) into your user folder if you can't use sudo.
3. **Start Claude in that folder.**
   - **Terminal:** open a new terminal in the folder, type `claude` and press Enter. If Claude Code was just installed, it asks you to sign in once.
   - **Desktop app:** start a new session in the Code tab with that folder. If the installer just installed Node.js or Git, quit the app completely and reopen it first, so it can find them.

Claude then offers `/ingot:start`, which tunes it to the project.

The installer writes the setup into the project's `.claude/settings.json`. If the project is in git, commit that file, and teammates and cloud sessions get the same setup.

## Commands

Type these inside Claude, in a project with Ingot. You only need to remember the first one: `/ingot:start` picks the right next command for the folder.

| Command | What it does | Claude offers it when |
|---|---|---|
| `/ingot:start` | Looks at the folder and runs the right command below, or shows a status table: category, settings, plugins, packs | a folder Ingot hasn't tuned yet |
| `/ingot:kickoff` | Asks what you're making, picks the simplest setup, and produces a real first result | the folder is empty, or you have a new idea |
| `/ingot:status` | Says in five lines where the work stands, for one repo or every repo in a folder: done, running, waiting on you, and what to do next. Its script only reads | you ask what's next or where things are |
| `/ingot:queue` | Works through GitHub issues labelled `ready` or a TODO file, one item at a time: build on a branch, check, review, ship as the project's policy says. Stops for real decisions and after 3 items by default | you have a list to get through |
| `/ingot:specialize` | Sets the project's category, writes a short CLAUDE.md with the real commands or workflow, turns off tools the project doesn't use, suggests packs, and learns from your past sessions | an existing project Ingot hasn't tuned |
| `/ingot:workflow` | Maps how the whole project gets done (not just the code) from evidence and a few questions, then applies only the improvements you approve | you ask to optimize or speed up how you work |
| `/ingot:delegate` | Splits one request across several projects into briefed sessions or subagents (scope, what's off limits, a branch or restore copy, how done is checked), then checks each result itself | one task fans out to several projects or folders |
| `/ingot:cleanup` | Saves a restore point, then fixes dead code, over-engineering, test slop, doc bloat, silent failures and hardcoded secrets, each verified and committed on its own | older code needs fixing |
| `/ingot:build-to-target` | Pins a target (a screenshot, a page, an example), then builds, looks, compares and fixes until the real result matches | you're making something you'll look at or run |
| `/ingot:launch-check` | Checks and fixes the 20 things websites usually miss (security, SEO, accessibility, speed, legal), and offers free hosting on GitHub Pages | you type it, before a site goes live |
| `/ingot:advice` | Vets a tip, post, video or talk (original source, official docs, critiques, numbers), grades it, and applies what holds up in its strongest form: a lint rule or test first, a CLAUDE.md line last. With no argument, checks the project against the advice library | you share AI-coding advice, or ask whether a tip is worth following |
| `/ingot:compliance` | Checks legal, privacy, security, accessibility and licence gaps (GDPR, US state privacy, cookies, WCAG, COPPA, CAN-SPAM, payments, the EU AI Act), runs free scanners, fixes what you approve, and reports each item with its source. A checklist, not legal advice | you ask whether a project is compliant or safe to launch |
| `/ingot:settings` | Shows or changes the reply style, the coaching level and the project's category, e.g. `/ingot:settings style core coach extra` | you type it |
| `/ingot:update` | Updates Claude Code, Ingot, the plugins and the tools, re-checks CLAUDE.md, and lists duplicate or dead setup entries for you to approve one by one | the project was last tuned over a month ago |

## Installer options

| You want to | Run | Where |
|---|---|---|
| Turn Ingot on for a project | the install line | in the project folder |
| Update | the install line again, or `/ingot:update` inside Claude | in the project folder |
| Turn Ingot off for a project | the install line with `--remove` | in the project folder |
| Turn Ingot on for every project on this PC | the install line with `--user` | any folder |

None of these need admin. The installer refuses to run in your home, Desktop, Documents or Downloads folder, because those hold many projects rather than one. To add an option such as `--user` or `--remove`, the install line looks like this:

- **Windows:** `& ([scriptblock]::Create((irm https://raw.githubusercontent.com/CIGIBWARIN/ingot/stable/install.ps1))) --user`
- **macOS / Linux:** `curl -fsSL https://raw.githubusercontent.com/CIGIBWARIN/ingot/stable/install.sh | bash -s -- --user`

To turn a PC-wide setup off again, use `--remove --user`.

## Terminal and desktop app

Ingot works the same way in both, because they share the same settings, plugins and project files. The differences are in the app itself:

| | Terminal (`claude`) | Desktop app (Code tab) |
|---|---|---|
| Coaching tips | name slash commands, such as `/plan`, `/clear` and `/model` | name the app's menus and shortcuts instead, such as the mode menu (Ctrl+Shift+M), New session (Ctrl+N) and the model picker |
| Spinner tips while Claude works | shown | not shown |
| Updating Claude Code | `claude update` (or `/ingot:update`) | Help > Check for Updates (Claude > Check for Updates on a Mac); the app has its own copy |
| Screenshots | paste with Ctrl+V (Alt+V on Windows) | drag them in or use the + button |
| Extras | `claude -p` for scripts | browser, diff and terminal panes, scheduled tasks, side chats |

The desktop app doesn't load plugins in WSL sessions, so open Windows folders directly instead.

## Two levels of specialization

**General:** each project gets one or more categories, and each category loads its own short rules:

| Category | For | Its rules |
|---|---|---|
| **coding** | apps, sites, scripts, extensions | Tests only where things can break. Code lives with what uses it, shared once a second page needs it, in files split by feature. To-do lists change in the same commit as the work. Comments only where the code can't say why. Look at the real result. |
| **content** | writing, social, newsletters, video, visual design | Match the existing voice. Never invent quotes or stats. Humanizer pass on final drafts. `/watch` for video references. |
| **agentic** | automations, ops, scheduled and browser tasks | Preview and confirm before anything that touches the outside world. Safe re-runs, a log of each run, `/schedule` for recurring work. |
| **research** | sources, data, analysis, reports | Every claim sourced. Facts and opinions kept apart. Raw data left untouched, and the working for every number shown. |

Until a project has been specialized, Claude assumes coding if it finds code, and loads no category rules otherwise.

**Specific:** `/ingot:specialize` then tailors Claude to the project itself:

- its commands or workflow, voice and layout, written into a CLAUDE.md of 60 lines or fewer
- the plugins it doesn't need, turned off
- up to two matching packs
- skills for tasks you repeat

## How it works

**Every session starts with nine short working rules:**

- **Done means verified:** run a check and say what it showed. Checked here is not checked live.
- **Keep big work undoable:** settle the scope, work on a branch or a restore copy, and leave other sessions' unsaved work alone.
- **Outside effects need an OK:** push, deploy, merge, send, buy or delete only when you say so or a recorded standing OK covers it.
- **Do it yourself** before asking you to.
- **Don't get stuck:** change approach after two failures, and give every wait a deadline.
- **An example shows a kind, not the job.**
- **Ask once, not often:** batched questions with suggested defaults, only when the answer changes the result.
- **Delegate on the cheapest model that can do the job.**
- **Sourced advice:** before advising on how to work with Claude or changing a project's CLAUDE.md, hooks or checks, Claude reads the matching topic in the advice library.

**What it costs.** Measured on the text the hooks actually send; tokens are estimated at four characters each, and the exact length moves a little with the plugin's install path.

| What is sent | Characters | About tokens |
|---|---|---|
| Session start, default settings, a folder without code | 5,900 | 1,500 |
| Session start, default settings, a code project | 7,300 | 1,800 |
| Session start, every category, `core` style, `extra` coaching | 9,300 | 2,300 |
| Each helper agent | 720 | 180 |

The descriptions of Ingot's commands and agent add about 930 tokens (the estimate `claude plugin details ingot` gives). Claude Code caps each hook output at 10,000 characters, so a session start sends two, and the checks fail if either passes 9,000.

**Long sessions.** When Claude Code compacts a conversation, at any size you set with `/autocompact`, Ingot tells the summary to keep your limits and approvals word for word, what was decided, tried and really checked, and where the work stands. Afterwards Claude gets the rules again plus the repo's real state, and checks both before going on.

**Model notes.** Each model has its own habits, so Ingot adds two or three lines for the one answering, taken from Anthropic's prompting guide for it. Each note names the version it was written for (now Fable 5.2, Opus 5.5 and Sonnet 5.5) and goes only to that version: a newer model gets nothing until the note is refreshed. When Ingot can't tell the model yet, the first prompt gets all three (about 1,260 characters) and Claude applies only a section that matches it. Notes are added again only after `/model` switches, or after `/clear` or `/compact`.

**Coaching.** Claude does the pro move itself when it can. When a move needs you, it ends a reply with a `Tip:` line, and only when that tip's moment has just happened. Each tip appears at most once per session. Every level knows the same tips, such as `/plan` for big tasks, `/clear` after two failed corrections, `/code-review` before you ship, the installed skill or free pack that fits the task, and any command, connector or app feature that helps right now. Tips are suggestions, not fixed rules: Claude weighs how much each would help in the moment. The level sets how readily it speaks up:

| Level | How often Claude gives a tip |
|---|---|
| `off` | never |
| `light` | only when it really matters, because skipping it would cost you real time, work or quality; most replies have none |
| `full` (default) | whenever one would clearly help, at most one per reply |
| `extra` | whenever anything would help, up to two per reply |

In the terminal, habits that don't need timing appear as spinner tips while Claude works, which costs no context. One example: Esc twice undoes Claude's file edits.

**Reply style.** `lite` is the default: the answer comes first, steps are numbered, progress is said plainly, and Claude doesn't narrate between tool calls. `core` is a full ADHD-friendly set, with the next action first, state restated each turn, visible wins and lists of 5 items at most. `off` turns both off.

**Settings.** Change the reply style, coaching level or category with `/ingot:settings`. Changes apply from the next session.

**Project offers.** Claude offers `/ingot:start` once per new session in a folder Ingot hasn't tuned. If you decline, Claude records that and doesn't ask again. Folders like home, Desktop, Documents and Downloads never get an offer.

**Guard.** Before a shell command that loses work or prints secrets, Claude Code asks you first, with one line on what is lost and a safer command. It covers force pushes, `reset --hard`, `clean -f`, `--no-verify`, removing Docker volumes, dropping or truncating databases, formatting disks, recursive deletes of a root, home, drive, parent folder, wildcard or variable (and any over `ssh`), and printing `.env` files or tunnel credentials, also inside `ssh`, `bash -c` and command chains. Ordinary build-folder deletes, commit messages and searches don't prompt. It is a seat belt against accidents, not a security boundary: a script or an unusual spelling gets past it. Set `"INGOT_GUARD": "off"` under `env` in settings to turn it off.

**Session start** also says when Ingot couldn't load its rules, and, in a repo with a remote, how many commits are on no remote.

**While you work:**

- in code projects, a reminder when Claude creates a stray summary or progress doc
- warnings about risky code, and a review of each commit
- type errors right after each edit

## What's included

| Plugin | What it does |
|---|---|
| `ingot-advice` (this repo) | The advice: rules, categories, coaching, reply style, project offers, the guard hook, and the [advice library](plugins/ingot-advice/advice/README.md) behind them. |
| `ingot` (this repo) | The skills: the [commands](#commands) and a silent-failure-hunter agent. |
| [watch](https://github.com/bradautomates/claude-video) | `/watch <link or file>`: Claude watches videos using frames and a transcript, locally, with no account. |
| [humanizer](https://github.com/blader/humanizer) | Removes the signs of AI writing from posts, emails and pages. |
| `context7` | Up-to-date docs for the libraries a project uses. |
| `security-guidance` | Warns about risky code and reviews commits and pushes, using Sonnet. The per-turn review is off, which saves about 30k tokens a turn. |
| `pyright-lsp`, `typescript-lsp` | Type errors after each edit, for Python and TypeScript/JavaScript. |
| [taste-skill](https://github.com/Leonxlnx/taste-skill) | Art direction for web pages and app screens, checked in a real browser. |

**Third-party plugins are pinned** to releases that passed Ingot's evals (`evals/`). Ingot never edits them; it only decides when they load. A new release is adopted only after its evals pass again.

**Optional packs** go into individual projects through `/ingot:specialize`:

- agent-browser for browser automation
- marketing and copy
- logos and brand kits
- launch videos for finished projects
- a startup founder kit (pricing, validation, pitch deck)
- 3D: three.js web scenes and Blender
- scroll and timeline animation (GSAP) and shadcn/ui components
- games: Godot, Phaser and PixiJS
- data files and local SQL (DuckDB)
- slides
- fiction
- video creation
- trend research
- academic research
- Obsidian
- mobile apps
- financial modeling
- Anthropic's business-role plugins
- type checking for other languages (Go, Rust, Java, C# and more)
- Chrome DevTools for web performance
- building Claude plugins and MCP servers
- diagrams

See [`packs.md`](plugins/ingot/skills/specialize/packs.md).

**Already built in, so not added here:**

- your Claude account's Word, Excel, PowerPoint, PDF, deep-research and skill-creator skills
- Claude Code's `/code-review`, `/security-review`, `/simplify`, `/run`, `/verify`, `/plan`, `/schedule`, `/doctor`, `/usage` and `/insights`
- auto memory and the built-in browser

## Cost and privacy

Everything runs on your Claude subscription's usage limits, and nothing is billed separately. Don't set `ANTHROPIC_API_KEY`, because that switches Claude Code to API billing.

These parts go online:

- **context7:** looks up library names
- **`/watch`:** downloads the video you give it
- **taste:** fetches free images and fonts
- **security-guidance:** reviews commits through your Claude sign-in

Nothing else sends your files anywhere.

## Install details

- **Installed once per PC and shared by every project:** Git, Node.js 22 or newer, Python, Claude Code, ffmpeg and yt-dlp (about 330 MB), the language servers (about 60 MB) and the plugin files. Large tools are never copied into each project.
- **Per project:** Claude adds only small files, such as `.claude/settings.json`, `CLAUDE.md` and `.claude/.ingot-checked`.
- **Just Ingot's two plugins,** without the other plugins and tools: inside Claude, type `/plugin marketplace add CIGIBWARIN/ingot#stable`, then `/plugin install ingot-advice@ingot` and `/plugin install ingot@ingot`. Either one also works alone.
- **If something fails,** the installer ends with a "Not installed:" list that says how to fix each item.

## Removing it

Each of these is the install line with options added, as shown in [Installer options](#installer-options).

- **Turn it off for one project:** add `--remove`, in that folder. Your own settings in that file are kept. If Ingot is also on PC-wide, it is switched off for just this project.
- **Turn off a PC-wide setup (`--user`):** add `--remove --user`. Projects you set up one by one keep working.
- Shared tools like Node and Python stay installed either way.
- **After deleting project folders:** add `--prune` to clear their leftover plugin entries. `/ingot:update` also does this.

## Customize

Ingot installs from this repo, so to customize it, fork it first and replace `CIGIBWARIN/ingot` with your fork in `install.ps1`, `install.sh` and `marketplaces.txt`.

| To change | Edit |
|---|---|
| Plugins | `plugins.txt` (third-party plugins also need their source added to `marketplaces.txt`) |
| Working rules | `plugins/ingot-advice/rules.md` |
| Category rules | `plugins/ingot-advice/categories/*.md` |
| Coaching | `plugins/ingot-advice/coach/*.md` |
| Reply styles | `plugins/ingot-advice/style/*.md` |
| Advice library | `plugins/ingot-advice/advice/*.md` (or run `/ingot:advice` on a tip inside this repo) |
| Packs | `plugins/ingot/skills/specialize/packs.md` |
| Defaults and spinner tips | `settings.json` (values already set in a project take priority) |

Then push to your fork, and run your fork's install line again in each project. Every few months, try a session with `claude --safe-mode`, which runs with no add-ons, and keep only what still helps.

**Maintainers:** users get the `stable` branch, so work on `main` reaches nobody until it is released. GitHub runs `node evals/check.mjs` on every push, and real installs on clean Linux, macOS and Windows machines when the installer changes. `node evals/run.mjs` runs the evals on your subscription. When both pass, release with `git push origin main:stable`. `/maintain` inside this repo reviews upstream changes and runs the evals before any pin moves.

## License

[MIT](LICENSE): free to use. If you republish or repackage it, keep the copyright notice. It includes material adapted from [ECC](https://github.com/affaan-m/ECC) (MIT, `plugins/ingot/LICENSE-ECC.txt`) and [i-have-adhd](https://github.com/ayghri/i-have-adhd) (MIT, `plugins/ingot-advice/LICENSE-i-have-adhd.txt`).
