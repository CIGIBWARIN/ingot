# Ingot

**One install that makes [Claude Code](https://claude.com/claude-code) better at whatever you use it for.** You don't collect tips, pick tools or learn setup. Ingot has done that part: Claude plans big changes, checks its work before calling it done, keeps replies and code short, and asks before anything risky. Eight commands cover the rest.

It works for coding, writing, automations and research, and needs no experience.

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

Claude then offers `/ingot:start`, which sets it up for the project.

The installer writes the setup into the project's `.claude/settings.json`. If the project is in git, commit that file, and teammates and cloud sessions get the same setup.

## Commands

Type these inside Claude. You only need the first one.

| Command | What it does |
|---|---|
| `/ingot:start` | Starts a new project, sets up an existing one, or says where the work stands and what's next. It looks at the folder and picks |
| `/ingot:build` | Makes something match a target, such as a screenshot or example: builds, looks at the real result, fixes the gaps |
| `/ingot:check` | Checks whether it's ready for real people: security, privacy and legal duties, accessibility, speed and more. It builds the list for your project from recognised standards, and fixes what's safe to. Not legal advice |
| `/ingot:cleanup` | Fixes the worst problems in old code, in steps you can undo |
| `/ingot:delegate` | Gets many jobs done and checked: one request across several projects, or a to-do list worked through item by item |
| `/ingot:improve` | Finds what slows a project down and fixes what you approve. Give it a tip, post or video and it checks whether it's true first |
| `/ingot:settings` | Changes how Ingot behaves. `/ingot:settings tune` sets Claude up for this project |
| `/ingot:update` | Updates everything and finds leftovers |
| `/ingot:help` | Lists these commands. Add a name, such as `/ingot:help check`, to hear more about one |

You can also just ask in your own words, and Claude uses the command that fits.

## Settings

Type `/ingot:settings` and say what you want, such as "shorter replies" or "stop the tips". Changes start with your next session.

| Setting | Choices (default first) |
|---|---|
| **Replies** | `short`: the answer first, a few clear steps, easy to act on with ADHD. `detailed`: the same, with the reasoning. `off`: Claude's own style |
| **Tips** | `on`: one when it clearly helps. `rare`: only when it really matters. `off` |
| **Type** | `auto`, or `coding`, `content`, `agentic`, `research`. Set per project |
| **Guard** | `on`: asks before a command that could lose work or show secrets. `off` |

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
| Tips | name slash commands, such as `/plan` and `/clear` | name the app's own menu where it has one, such as the mode menu (Ctrl+Shift+M) for planning |
| Spinner tips while Claude works | shown | not shown |
| Updating Claude Code | `claude update` (or `/ingot:update`) | Help > Check for Updates (Claude > Check for Updates on a Mac); the app has its own copy |
| Screenshots | paste with Ctrl+V (Alt+V on Windows) | drag them in or use the + button |
| Extras | `claude -p` for scripts | browser, diff and terminal panes, scheduled tasks, side chats |

The desktop app doesn't load plugins in WSL sessions, so open Windows folders directly instead.

## Project types

Each type loads its own few rules, and a project can have more than one:

| Type | For | Its rules in short |
|---|---|---|
| **coding** | apps, sites, scripts, extensions | Test what could really break. Code lives with what uses it, and is shared once a second place needs it. Look at the real result |
| **content** | writing, social, newsletters, video, design | Match the existing voice. Never invent quotes or numbers |
| **agentic** | automations and scheduled tasks | Preview before touching the outside world. Safe to run twice. Keep a log |
| **research** | sources, data, reports | A source for every claim. Facts kept apart from opinions. Raw data untouched |

With `auto`, a folder with code counts as coding, and any other folder loads no type rules.

`/ingot:start` or `/ingot:settings tune` goes further for one project: a short CLAUDE.md with the commands that really work, plugins it can't use turned off, and up to two matching packs.

## How it works

**Every session starts with nine short rules:** check before saying done, keep big work undoable, get an OK before outside effects, do it yourself before asking the user, change approach when stuck, do only what was asked, write little, delegate cheaply, and use sourced advice.

**Write little** covers comments too. Claude comments only a reason or a trap the code can't show, because it can read what the code does.

**What it costs.** Measured on the text Ingot sends; tokens are estimated at four characters each.

| What is sent | About tokens |
|---|---|
| Session start, a folder without code | 1,200 |
| Session start, a code project | 1,400 |
| Session start, every type at once | 1,800 |
| The list of skills and agents, Ingot's and the plugins' | 1,050 |
| Each helper agent | 200 |

The skill list comes on top of every session start. Context7 also adds its own instructions and tools, which aren't counted here; `/ingot:settings tune` turns off what a project can't use.

**Long sessions.** When Claude Code summarizes a long chat, at any size you set with `/autocompact`, Ingot tells the summary to keep your limits and approvals word for word, what was decided and tried, and where the work stands. Afterwards Claude gets the rules again plus the project's real state, and checks both before going on.

**Model notes.** Each model has its own habits, so Ingot adds two or three lines for the exact version answering, from Anthropic's guide for it. A newer model gets nothing until its note is written.

**Guard.** Before a command that loses work or prints secrets, Claude Code asks you, says what is lost and names a safer command. It covers force pushes, `reset --hard`, `clean -f`, `--no-verify`, Docker volumes, dropping databases, formatting disks, deleting a home or system folder, the folder you are in, or a whole project in a usual place such as `~/projects` (also through a variable, or a list piped into the delete), and printing `.env` files or tunnel credentials, also inside `ssh` and command chains. It is a seat belt, not a lock: a script, an unusual spelling, or a folder named directly after a `cd` gets past it.

**Offers.** Claude offers `/ingot:start` once per new session in a folder Ingot hasn't set up. Say no and it doesn't ask again there. It also mentions commits that exist only on your PC.

**While you work,** code projects also get type errors after each edit, warnings about risky code, a review of each commit, and a reminder when Claude creates a document you may not need, such as `IMPLEMENTATION_SUMMARY.md`.

## What's included

| Plugin | What it does |
|---|---|
| `ingot-advice` (this repo) | What works on its own: rules, project types, tips, reply style, the guard, and the [advice library](plugins/ingot-advice/advice/README.md) behind them. |
| `ingot` (this repo) | The skills: the [commands](#commands) and a silent-failure-hunter agent. |
| [watch](https://github.com/bradautomates/claude-video) | `/watch <link or file>`: Claude watches videos using frames and a transcript, locally, with no account. |
| [humanizer](https://github.com/blader/humanizer) | Removes the signs of AI writing from posts, emails and pages. |
| `context7` | Up-to-date docs for the libraries a project uses. |
| `security-guidance` | Warns about risky code and reviews commits and pushes, using Sonnet. The per-turn review is off, which saves about 30k tokens a turn. |
| `pyright-lsp`, `typescript-lsp` | Type errors after each edit, for Python and TypeScript/JavaScript. |
| [taste-skill](https://github.com/Leonxlnx/taste-skill) | Art direction for web pages and app screens, checked in a real browser. |

**Watch, humanizer and taste-skill are pinned** to releases that passed Ingot's evals (`evals/`), and a new release is adopted only after its evals pass again. The other four (`context7`, `security-guidance` and the two `-lsp` plugins) come from Anthropic's plugin list, which has no releases to pin, so they follow its latest version. Ingot never edits any of them; it only decides when they load.

**Optional packs** go into individual projects. `/ingot:settings tune` suggests them:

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

See [`packs.md`](plugins/ingot/skills/settings/packs.md).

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
| Project type rules | `plugins/ingot-advice/categories/*.md` |
| Tips | `plugins/ingot-advice/coach/tips.md` |
| Reply styles | `plugins/ingot-advice/style/*.md` |
| Advice library | `plugins/ingot-advice/advice/*.md` (or run `/ingot:improve` on a tip inside this repo) |
| Packs | `plugins/ingot/skills/settings/packs.md` |
| Defaults and spinner tips | `settings.json` (values already set in a project take priority) |

Then push to your fork, and run your fork's install line again in each project. Every few months, try a session with `claude --safe-mode`, which runs with no add-ons, and keep only what still helps.

**Maintainers:** users get the `stable` branch, so work on `main` reaches nobody until it is released. GitHub runs `node evals/check.mjs` on every push, and real installs on clean Linux, macOS and Windows machines when the installer changes. `node evals/run.mjs` runs the evals on your subscription. When both pass, release with `git push origin main:stable`. `/maintain` inside this repo reviews upstream changes and runs the evals before any pin moves.

## License

[MIT](LICENSE): free to use. If you republish or repackage it, keep the copyright notice. It includes material adapted from [ECC](https://github.com/affaan-m/ECC) (MIT, `plugins/ingot/LICENSE-ECC.txt`) and [i-have-adhd](https://github.com/ayghri/i-have-adhd) (MIT, `plugins/ingot-advice/LICENSE-i-have-adhd.txt`).
