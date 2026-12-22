// SessionStart / SubagentStart: inject the working rules and the project's category rules, and (argv[2] = coach)
// coaching, reply style and at most one project offer. Helper agents (argv[2] = SubagentStart) get only the short subagent rules.
// PreCompact prints what the summary must keep, as plain text.
// This is the advice half of Ingot; the /ingot:* skills live in the separate `ingot` plugin.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { safeList, isCodeProject, modelState } from './project.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// The pack list lives in the skills half (plugin `ingot`). Look in this folder (eval copies merge both halves), beside
// it in the repo (plugins/ingot), then in the plugin cache (cache/<marketplace>/ingot/<version>), same version first.
function packsFile() {
  const rel = path.join('skills', 'specialize', 'packs.md');
  const cache = path.join(root, '..', '..', 'ingot');
  const versions = safeList(cache).map((v) => path.join(cache, v)).sort((a, b) => mtime(b) - mtime(a));
  return [root, path.join(root, '..', 'ingot'), path.join(cache, path.basename(root)), ...versions]
    .map((d) => path.join(d, rel)).find((f) => fs.existsSync(f)) ?? '';
}
const mtime = (f) => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } };
const packs = packsFile();
const paths = { '{packs}': packs ? `\`${packs}\`` : '`/ingot:specialize`', '{advice}': `\`${path.join(root, 'advice')}\`` };
// The desktop app's Code tab swaps some terminal commands for its own menus. A line ending in {cli} or {desktop}
// loads only there; CLAUDE_CODE_ENTRYPOINT isn't documented, so the app's version variable backs it up.
const surface = process.env.CLAUDE_CODE_ENTRYPOINT === 'claude-desktop' || process.env.CLAUDE_CODE_DESKTOP_APP_VERSION ? 'desktop' : 'cli';
const tag = / \{(cli|desktop)\}$/;
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').split(/\r?\n/)
  .filter((l) => !tag.test(l) || l.endsWith(`{${surface}}`)).map((l) => l.replace(tag, '').replace(/\{packs\}|\{advice\}/g, (m) => paths[m])).join('\n');
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, '')); } catch { return {}; } };

// Settings come from env (settings.json "env") or, as a fallback, the settings files themselves.
// Names before the Ingot rename (CLAUDE_SETUP_*) still work.
function setting(name) {
  const keys = [`INGOT_${name}`, `CLAUDE_SETUP_${name}`];
  for (const k of keys) if (process.env[k]) return process.env[k];
  for (const f of ['.claude/settings.local.json', '.claude/settings.json', path.join(os.homedir(), '.claude', 'settings.json')]) {
    const env = readJson(f).env ?? {};
    for (const k of keys) if (env[k]) return env[k];
  }
  return '';
}

const pick = (name, allowed, fallback) => { const v = setting(name).toLowerCase(); return allowed.includes(v) ? v : fallback; };

const CATEGORIES = ['coding', 'content', 'agentic', 'research'];
// Category comes from /ingot:specialize (INGOT_CATEGORY); before that, code files imply coding.
function categories() {
  const set = setting('CATEGORY').toLowerCase().split(/[\s,]+/).filter((c) => CATEGORIES.includes(c));
  if (set.length) return set;
  return isCodeProject() ? ['coding'] : [];
}

function offer() {
  const cwd = path.resolve('.');
  const home = path.resolve(os.homedir());
  const personal = ['Desktop', 'Documents', 'Downloads', 'OneDrive'].map((d) => path.join(home, d).toLowerCase());
  // OneDrive's folder backup moves Desktop and Documents to ~/OneDrive[ - Org]/Desktop and so on.
  if (cwd === home || cwd === path.parse(cwd).root || personal.includes(cwd.toLowerCase()) ||
    /[\\/]OneDrive[^\\/]*([\\/](Desktop|Documents|Downloads|Pictures))?$/i.test(cwd)) return '';
  if (fs.existsSync('.claude/.ingot-declined')) return '';
  const files = safeList('.').filter((f) => !f.startsWith('.') && !['desktop.ini', 'Thumbs.db'].includes(f));
  const stamp = ['.claude/.ingot-checked', '.claude/.claude-setup-checked'].find((f) => fs.existsSync(f));
  const say = (why) => `\n## This project\n- ${why}: offer \`/ingot:start\` once, early, in one line. If the user declines, create the empty file \`.claude/.ingot-declined\` so it is never offered again here.\n`;
  if (files.length === 0) return stamp ? '' : say('The folder is empty, so it can start a new project of any kind');
  if (!stamp) {
    const hasInstructions = ['CLAUDE.md', '.claude/CLAUDE.md', 'AGENTS.md', 'CLAUDE.local.md'].some((f) => fs.existsSync(f));
    return say(hasInstructions ? 'Ingot never tuned this project' : 'This project has no CLAUDE.md yet, so Ingot can tune Claude to it');
  }
  const days = (Date.now() - fs.statSync(stamp).mtimeMs) / 864e5;
  return days > 30 ? say(`Ingot last tuned this project ${Math.floor(days)} days ago, so it can refresh it`) : '';
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', timeout: 2000, stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true }).trim();

// Right after a compaction: a summary can be wrong or old, so point at the real state.
function afterCompact() {
  let now = '';
  try {
    const dirty = git('status', '--porcelain').split('\n').filter(Boolean).length;
    now = `- Right now: branch \`${git('branch', '--show-current') || 'none (detached)'}\`, ${dirty} uncommitted file${dirty === 1 ? '' : 's'}, last commit ${git('log', '-1', '--format=%h')}.\n`;
  } catch {}
  return `\n## After the summary\n- The conversation was just summarized. Before going on, check the summary against the real state: git, the task list, running jobs, and the files you are about to change. Read a file again before editing it.\n- Limits the user set still hold. An approval counts only if the summary shows the user gave it for this exact action and it isn't used up; otherwise ask again.\n${now}`;
}

// Commits that exist only on this PC, in a repo that has somewhere to push them. Silent on any failure.
function unpushed() {
  try {
    if (!git('remote')) return '';
    const n = git('log', '--branches', '--not', '--remotes', '--format=%h').split('\n').filter(Boolean).length;
    return n ? `\n## Unpushed work\n- ${n} commit${n > 1 ? 's are' : ' is'} on no remote: say so in one line and offer to push or open a PR.\n` : '';
  } catch { return ''; }
}

const part = process.argv[2] ?? 'rules';
const sub = part === 'SubagentStart';
const send = (additionalContext) => process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: sub ? 'SubagentStart' : 'SessionStart', additionalContext } }));

try {
  // Claude Code caps each hook's context at 10,000 characters, so a session start runs this twice:
  // once for the rules and category rules, once (argv[2] = coach) for coaching, reply style and the offer.
  let input = {};
  try { input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch {}
  let context = '';
  if (part === 'PreCompact') process.stdout.write(read('compact.md'));
  else if (sub) context = read('subagent.md');
  else if (part === 'rules') {
    context = read('rules.md');
    // A fresh context: model-notes.mjs adds the model's notes again on the next prompt.
    if (input.session_id) fs.rmSync(modelState(input.session_id), { force: true });
    for (const c of categories()) context += read(`categories/${c}.md`);
    if (input.source === 'compact') context += afterCompact();
  } else {
    // Coaching: off, light, full (default) or extra. Every level gets the same tips; a line starting `[level]`
    // says how often that level speaks up. Reply style: off, lite (default) or core.
    const coach = pick('COACH', ['off', 'light', 'full', 'extra'], 'full');
    if (coach !== 'off') context += read('coach/tips.md').split('\n')
      .filter((l) => !/^\[(light|full|extra)\] /.test(l) || l.startsWith(`[${coach}] `))
      .map((l) => l.replace(/^\[\w+\] /, '')).join('\n');
    const style = pick('STYLE', ['off', 'lite', 'core'], 'lite');
    if (style !== 'off') context += read(`style/${style}.md`);
    // Offers only on a fresh start, so /clear and /compact don't repeat them.
    if (!input.source || input.source === 'startup') context += offer() + unpushed();
  }
  if (context) send(context);
} catch (e) {
  // Never block a session, but never lose the rules without a word either.
  if (part !== 'PreCompact') send(`Ingot could not load its rules (${String(e.message).split('\n')[0]}). Tell the user in one line and suggest \`/ingot:update\`.`);
}
