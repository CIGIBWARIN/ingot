#!/usr/bin/env node
// Fast checks that need no Claude sign-in: syntax, JSON, list consistency and hook behavior.
// Runs on every push (.github/workflows/check.yml); run it locally with `node evals/check.mjs`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const repo = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const hooks = path.join(repo, 'plugins', 'ingot', 'hooks');
const problems = [];
const check = (ok, what) => { if (!ok) problems.push(what); };
const lines = (f) => fs.readFileSync(path.join(repo, f), 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));

// Syntax of every script.
for (const f of ['setup.mjs', 'evals/run.mjs', 'evals/check.mjs', ...fs.readdirSync(hooks).map((h) => `plugins/ingot/hooks/${h}`)]) {
  if (!f.endsWith('.mjs')) continue;
  const r = spawnSync(process.execPath, ['--check', path.join(repo, f)], { encoding: 'utf8' });
  check(r.status === 0, `${f} has a syntax error: ${r.stderr.trim().split('\n')[0]}`);
}

// JSON files Claude Code or the installer read.
for (const f of ['settings.json', 'package.json', '.claude-plugin/marketplace.json', 'plugins/ingot/.claude-plugin/plugin.json', 'plugins/ingot/hooks/hooks.json']) {
  try { JSON.parse(fs.readFileSync(path.join(repo, f), 'utf8')); } catch (e) { problems.push(`${f} is not valid JSON: ${e.message}`); }
}

// Every plugin's marketplace is declared, and nothing is both shipped and retired.
const markets = new Set(lines('marketplaces.txt').map((l) => l.split(/\s+/)[0]));
for (const p of lines('plugins.txt')) check(markets.has(p.split('@')[1]), `plugins.txt: ${p} has no marketplace in marketplaces.txt`);
for (const p of lines('retired.txt')) check(!lines('plugins.txt').includes(p), `${p} is in both plugins.txt and retired.txt`);

// Hooks, run the way Claude Code runs them, in a throwaway code project.
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ingot-check-'));
const home = path.join(root, 'home'), tmp = path.join(root, 'project');
fs.mkdirSync(home);
fs.mkdirSync(tmp);
fs.writeFileSync(path.join(tmp, 'app.py'), '');
const hook = (file, args, input, env = {}) => {
  const clean = { ...process.env, HOME: home, USERPROFILE: home, CLAUDE_CODE_DESKTOP_APP_VERSION: '', INGOT_STYLE: '', INGOT_COACH: '', INGOT_CATEGORY: '', ...env };
  const r = spawnSync(process.execPath, [path.join(hooks, file), ...args], { cwd: tmp, input: JSON.stringify(input), encoding: 'utf8', env: clean });
  try { return JSON.parse(r.stdout).hookSpecificOutput.additionalContext; } catch { return ''; }
};
for (const [surface, expect, absent] of [['cli', '`/plan <task>`', 'mode menu'], ['claude-desktop', 'mode menu', '`/plan <task>`']]) {
  for (const coach of ['light', 'full', 'extra']) {
    const env = { CLAUDE_CODE_ENTRYPOINT: surface, INGOT_COACH: coach, INGOT_STYLE: 'core', INGOT_CATEGORY: 'coding,content,agentic,research' };
    const parts = [hook('session-rules.mjs', [], { source: 'startup' }, env), hook('session-rules.mjs', ['coach'], { source: 'startup' }, env)];
    const c = parts.join('');
    check(c.includes('## Working rules'), `session hook (${surface}, ${coach}): no working rules`);
    check(c.includes('## Coding'), `session hook (${surface}, ${coach}): a code project got no coding rules`);
    check(!/\{(cli|desktop)\}/.test(c), `session hook (${surface}, ${coach}): a {cli}/{desktop} tag was left in`);
    check(c.includes(expect) && !c.includes(absent), `session hook (${surface}, ${coach}): wrong surface's tips`);
    for (const part of parts) check(part.length < 9000, `session hook (${surface}, ${coach}): one part is ${part.length} chars, too near Claude Code's 10,000 limit per hook`);
    check(!/^\[\w+\] /m.test(c) && c.includes(`Coaching is ${coach}:`) && (c.match(/Coaching is \w+:/g) ?? []).length === 1,
      `session hook (${surface}, ${coach}): not exactly this level's line`);
  }
}
check(hook('session-rules.mjs', ['SubagentStart'], {}).includes('## Working rules'), 'subagent hook: no rules');
check(hook('session-rules.mjs', ['coach'], { source: 'startup' }).includes('/ingot:start'), 'session hook: no /ingot:start offer in an untuned project');
check(!hook('session-rules.mjs', ['coach'], { source: 'clear' }).includes('/ingot:start'), 'session hook: offer repeated after /clear');
const docGuard = (name) => hook('doc-guard.mjs', [], { tool_input: { file_path: path.join(tmp, name) }, tool_response: { type: 'create' } });
check(docGuard('SUMMARY.md').includes('documentation file'), 'doc-guard: no reminder for SUMMARY.md');
check(!docGuard('notes.txt'), 'doc-guard: reminder for an ordinary file');
// A project's first file in docs/ is suspect; docs/ folders a project maintains, and archived copies, are not.
fs.mkdirSync(path.join(tmp, 'docs'));
fs.writeFileSync(path.join(tmp, 'docs', 'guide.md'), '');
check(docGuard('docs/guide.md').includes('documentation file'), 'doc-guard: no reminder for the first file in a new docs/ folder');
fs.mkdirSync(path.join(tmp, 'docs', 'archive', '2026-10-10'), { recursive: true });
fs.writeFileSync(path.join(tmp, 'docs', 'STATUS.md'), '');
check(!docGuard('docs/STATUS.md'), 'doc-guard: reminder in a docs/ folder the project maintains');
check(!docGuard('docs/archive/2026-10-10/progress-notes.md'), 'doc-guard: reminder for an archived copy');
check(/asked, including any files or tests it names/.test(hook('session-rules.mjs', ['SubagentStart'], {})), 'subagent rules: helpers may not write the tests they were asked for');
// Model notes: from the transcript's latest reply, once per model, again after a switch or a fresh context.
const transcript = path.join(root, 'transcript.jsonl');
const reply = (model) => fs.appendFileSync(transcript, JSON.stringify({ type: 'assistant', message: { model } }) + '\n');
const sid = `check-${process.pid}`;
const notes = (env) => hook('model-notes.mjs', [], { session_id: sid, transcript_path: transcript }, { ANTHROPIC_MODEL: '', ...env });
check(notes({ ANTHROPIC_MODEL: 'claude-fable-5-2' }).includes('## On Fable 5.2'), 'model notes: none from the configured model on the first prompt');
check(!notes({ ANTHROPIC_MODEL: 'claude-fable-5-2' }), 'model notes: repeated for the same model');
reply('claude-opus-5-5');
check(notes().includes('## On Opus 5.5'), 'model notes: none after switching to Opus');
reply('<synthetic>');
check(!notes(), 'model notes: a synthetic entry counted as a model switch');
hook('session-rules.mjs', [], { source: 'compact', session_id: sid });
check(notes().includes('## On Opus 5.5'), 'model notes: not added again after /compact');
reply('claude-haiku-5-5');
check(!notes(), 'model notes: notes for a model that has none');
const sid2 = `${sid}-b`, notes2 = () => hook('model-notes.mjs', [], { session_id: sid2, transcript_path: path.join(root, 'none.jsonl') }, { ANTHROPIC_MODEL: '' });
const first = notes2();
check(first.includes('## On Fable 5.2') && first.includes('## On Opus 5.5') && first.includes('model you are'), 'model notes: an unknown model did not get every labeled section');
fs.writeFileSync(path.join(root, 'none.jsonl'), JSON.stringify({ message: { model: 'claude-opus-5-5' } }) + '\n');
check(!notes2(), 'model notes: repeated once the model became known after the all-models notes');
fs.rmSync(path.join(os.tmpdir(), `ingot-model-${sid2}`), { force: true });
fs.rmSync(path.join(os.tmpdir(), `ingot-model-${sid}`), { force: true });
// setup.mjs, run for real against a throwaway home: every command it may call is a stub, so nothing on this PC changes.
const win = process.platform === 'win32';
const fake = path.join(root, 'fake.mjs');
fs.writeFileSync(fake, `import fs from 'node:fs';
import path from 'node:path';
const [name, ...a] = process.argv.slice(2);
const home = process.env.HOME, stateFile = path.join(home, 'state.json');
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
fs.appendFileSync(path.join(home, 'calls.log'), [name, ...a].join(' ') + '\\n');
if (name === 'python3') console.log('True');
if (name === 'yt-dlp') {
  const appData = process.env.APPDATA ? path.join(process.env.APPDATA, 'yt-dlp', 'config.txt') : '';
  const found = [process.platform === 'win32' ? appData : path.join(home, '.config', 'yt-dlp', 'config'), path.join(home, 'yt-dlp.conf')].find((f) => fs.existsSync(f));
  if (a[0] === '--help') console.log('--js-runtimes RUNTIME');
  // The real program prints the path in the PC's own code page, not UTF-8.
  if (a[0] === '-v') { if (found) process.stderr.write(Buffer.from('[debug] User config "' + found + '": []\\n', 'latin1')); process.exit(2); }
}
if (name === 'claude') {
  const scope = a[a.indexOf('--scope') + 1], here = scope === 'project' ? { projectPath: process.cwd() } : {};
  const same = (i, id) => i.id === id && i.scope === scope && i.projectPath === here.projectPath;
  if (a[1] === 'list') console.log(JSON.stringify(state.plugins));
  else if (a[1] === 'marketplace') {
    if (a[2] === 'list') console.log(JSON.stringify(state.markets));
    if (a[2] === 'add') { const [repo, ref] = a[3].split('#'); state.markets.push({ name: state.names[repo], ref }); }
    if (a[2] === 'remove') state.markets = state.markets.filter((m) => m.name !== a[3]);
  } else if (a[1] === 'install') state.plugins.push({ id: a[2], scope, ...here });
  else if (a[1] === 'uninstall') {
    if (state.broken === a[2]) process.exit(1);
    state.plugins = state.plugins.filter((i) => !same(i, a[2]));
  }
}
fs.writeFileSync(stateFile, JSON.stringify(state));
`);
const stubbed = ['claude', 'git', 'python3', 'ffmpeg', 'yt-dlp', 'winget', 'powershell', 'pyright', 'typescript-language-server', 'tsc'];
const names = Object.fromEntries(lines('marketplaces.txt').map((l) => l.split(/\s+/)).map(([n, s]) => [s.split('#')[0], n]));
let boxes = 0;
// A fresh home and project folder with the given plugins and marketplaces already installed.
function box({ plugins = [], markets = [], settings, user = 'home' } = {}) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(root, `box${boxes++}-`)));
  const home = path.join(dir, user), project = path.join(dir, 'project'), bin = path.join(home, '.local', 'bin');
  fs.mkdirSync(bin, { recursive: true });
  fs.mkdirSync(project);
  for (const name of stubbed) {
    if (win) fs.writeFileSync(path.join(bin, `${name}.cmd`), `@"${process.execPath}" "${fake}" ${name} %*\r\n`);
    else fs.writeFileSync(path.join(bin, name), `#!/bin/sh\nexec "${process.execPath}" "${fake}" ${name} "$@"\n`, { mode: 0o755 });
  }
  const state = path.join(home, 'state.json');
  const at = plugins.map(([id, scope]) => ({ id, scope, ...(scope === 'project' && { projectPath: project }), ...(scope === 'other' && { scope: 'project', projectPath: path.join(dir, 'other') }) }));
  fs.writeFileSync(state, JSON.stringify({ plugins: at, markets: markets.map((name) => ({ name })), names }));
  const projectSettings = path.join(project, '.claude', 'settings.json');
  if (settings) {
    fs.mkdirSync(path.dirname(projectSettings));
    fs.writeFileSync(projectSettings, JSON.stringify(settings));
  }
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(path|NoDefaultCurrentDirectoryInExePath|XDG_CONFIG_HOME|CLAUDE_CONFIG_DIR|SUDO_USER)$/i.test(k)));
  Object.assign(env, { HOME: home, USERPROFILE: home, APPDATA: path.join(home, 'AppData'), PATH: win ? `${bin};${path.join(process.env.SystemRoot, 'System32')}` : `${bin}:/usr/bin:/bin` });
  return {
    home, project,
    setup: (...args) => spawnSync(process.execPath, [path.join(repo, 'setup.mjs'), ...args], { cwd: project, env, encoding: 'utf8' }),
    calls: () => fs.existsSync(path.join(home, 'calls.log')) ? fs.readFileSync(path.join(home, 'calls.log'), 'utf8') : '',
    state: () => JSON.parse(fs.readFileSync(state, 'utf8')),
    settings: (file = projectSettings) => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null,
  };
}

// Windows looks in the current folder before PATH: a program planted in the project must not run.
if (win) {
  const b = box();
  const marker = path.join(b.home, 'planted');
  fs.writeFileSync(path.join(b.project, 'powershell.cmd'), `@echo ran>>"${marker}"\r\n`);
  b.setup('--no-tools', '--no-plugins');
  check(!fs.existsSync(marker), 'setup: ran a program planted in the project folder');
}

// Public plugins this setup once shipped may be the user's own: without an earlier Ingot here they and their marketplaces stay.
{
  const own = { enabledPlugins: { 'ponytail@ponytail': true }, extraKnownMarketplaces: { ponytail: {} } };
  const b = box({ plugins: [['ponytail@ponytail', 'user'], ['i-have-adhd@i-have-adhd', 'other']], markets: ['ponytail', 'i-have-adhd'], settings: own });
  const r = b.setup('--no-tools');
  check(r.status === 0, `setup: a first install failed: ${r.stdout}${r.stderr}`);
  check(!b.calls().includes('marketplace remove'), "setup: removed the user's own marketplace");
  check(b.settings().enabledPlugins['ponytail@ponytail'] === true && b.settings().extraKnownMarketplaces.ponytail, "setup: removed the user's own plugin from the project's settings");
}
// Updating an earlier Ingot still clears what it shipped.
{
  const b = box({ plugins: [['ingot@ingot', 'project'], ['ponytail@ponytail', 'project'], ['toolkit@claude-setup', 'other']], markets: ['ponytail', 'claude-setup'], settings: { enabledPlugins: { 'ingot@ingot': true, 'ponytail@ponytail': true } } });
  b.setup('--no-tools');
  check(b.calls().includes('marketplace remove ponytail') && b.calls().includes('marketplace remove claude-setup'), 'setup: kept a retired marketplace after an update');
  check(!('ponytail@ponytail' in b.settings().enabledPlugins), 'setup: kept a retired plugin after an update');
}

// A PC-wide install has nothing to do with the settings of the project it happens to run in.
{
  const b = box({ settings: {} });
  fs.writeFileSync(path.join(b.project, '.claude', 'settings.json'), '{ broken');
  const r = b.setup('--no-tools', '--user');
  check(r.status === 0, `setup --user: failed over a project's unreadable settings: ${r.stdout}${r.stderr}`);
}

// --remove takes back what Ingot set, not the user's own values or plugins.
{
  const b = box({ settings: { env: { SG_AGENTIC_MODEL: 'opus' } } });
  b.setup('--no-tools');
  const r = b.setup('--remove');
  check(r.status === 0 && b.settings()?.env?.SG_AGENTIC_MODEL === 'opus' && !('ENABLE_STOP_REVIEW' in b.settings().env), 'setup --remove: did not keep exactly the env value the user had');
  check(!b.state().plugins.length, 'setup --remove: left plugins installed');
}
for (const [args, scope] of [[['--remove', '--user'], 'user'], [['--remove'], 'project']]) {
  const b = box({ plugins: [['context7@claude-plugins-official', scope]] });
  const userFile = path.join(b.home, '.claude', 'settings.json');
  const file = scope === 'user' ? userFile : path.join(b.project, '.claude', 'settings.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // /ingot:settings writes INGOT_STYLE to the user settings for project-only installs too, so it is no sign of a setup here.
  fs.writeFileSync(file, JSON.stringify({ env: { SG_AGENTIC_MODEL: 'sonnet', INGOT_STYLE: 'core' } }));
  const r = b.setup(...args);
  check(r.status === 0 && r.stdout.includes('nothing was changed'), `setup ${args.join(' ')}: no notice where Ingot was never set up`);
  check(b.state().plugins.length === 1 && b.settings(file).env.SG_AGENTIC_MODEL === 'sonnet', `setup ${args.join(' ')}: removed things where Ingot was never set up`);
}
// A project under a PC-wide setup is only switched off.
{
  const b = box({ plugins: [['ingot@ingot', 'user'], ['context7@claude-plugins-official', 'project']] });
  b.setup('--remove');
  check(b.settings()?.enabledPlugins['ingot@ingot'] === false && b.state().plugins.length === 2, 'setup --remove: under a PC-wide setup it did more than switch Ingot off');
}
// Settings-only installs (--no-plugins) can still be removed.
{
  const b = box();
  b.setup('--no-tools', '--no-plugins');
  b.setup('--remove');
  check(b.settings() === null, 'setup --remove: left the settings of a --no-plugins install');
}
// After a partly failed removal, running it again finishes the job.
{
  const b = box();
  b.setup('--no-tools');
  const file = path.join(b.home, 'state.json');
  fs.writeFileSync(file, JSON.stringify({ ...b.state(), broken: 'context7@claude-plugins-official' }));
  check(b.setup('--remove').status === 1, 'setup --remove: a failed uninstall was not reported');
  fs.writeFileSync(file, JSON.stringify({ ...b.state(), broken: null }));
  b.setup('--remove');
  check(!b.state().plugins.length, 'setup --remove: a second run did not finish a partly failed removal');
}

// yt-dlp reads one user config: the option goes into that one, and a new file must not hide it.
for (const name of ['home', 'J\u00fcrgen']) {
  const b = box({ user: name });
  const mine = path.join(b.home, 'yt-dlp.conf');
  const other = win ? path.join(b.home, 'AppData', 'yt-dlp', 'config.txt') : path.join(b.home, '.config', 'yt-dlp', 'config');
  fs.writeFileSync(mine, '--no-mtime');
  const r = b.setup('--no-plugins');
  check(r.status === 0, `setup: the tools step failed with stubs: ${r.stdout}${r.stderr}`);
  check(fs.readFileSync(mine, 'utf8') === '--no-mtime\n--js-runtimes node\n' && !fs.existsSync(other), `setup: hid the user's yt-dlp config (${name})`);
}
{
  const b = box();
  b.setup('--no-plugins');
  const made = win ? path.join(b.home, 'AppData', 'yt-dlp', 'config.txt') : path.join(b.home, '.config', 'yt-dlp', 'config');
  check(fs.existsSync(made) && fs.readFileSync(made, 'utf8') === '--js-runtimes node\n', 'setup: no yt-dlp config where there was none');
}
// A home folder yt-dlp can't print in the PC's code page: the file made by the first run is still recognised.
{
  const b = box({ user: '\u65e5\u672c' });
  b.setup('--no-plugins');
  const r = b.setup('--no-plugins');
  check(r.status === 0 && !r.stdout.includes('Left your yt-dlp config'), "setup: did not recognise its own yt-dlp config under a home folder yt-dlp can't print");
}

fs.rmSync(root, { recursive: true, force: true });

if (problems.length) {
  console.log(`${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log('All checks passed.');
