#!/usr/bin/env node
// Fast checks that need no Claude sign-in: syntax, JSON, list consistency and hook behavior.
// Runs on every push (.github/workflows/check.yml); run it locally with `node evals/check.mjs`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { incomplete } from './complete.mjs';

const repo = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const hooks = path.join(repo, 'plugins', 'ingot-advice', 'hooks');
const problems = [];
const check = (ok, what) => { if (!ok) problems.push(what); };
const lines = (f) => fs.readFileSync(path.join(repo, f), 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));

// Syntax of every script.
for (const f of ['setup.mjs', 'evals/run.mjs', 'evals/complete.mjs', 'evals/check.mjs', 'plugins/ingot/skills/status/status.mjs', ...fs.readdirSync(hooks).map((h) => `plugins/ingot-advice/hooks/${h}`)]) {
  if (!f.endsWith('.mjs')) continue;
  const r = spawnSync(process.execPath, ['--check', path.join(repo, f)], { encoding: 'utf8' });
  check(r.status === 0, `${f} has a syntax error: ${r.stderr.trim().split('\n')[0]}`);
}

// An eval result only counts when every run finished: a partial or auth-failed one must not replace the last complete one.
const evalRun = (over) => ({ cases: [{ arms: { with: [{ error: null, graders: [{}], ...over }] } }] });
check(!incomplete(evalRun({})) && !incomplete(evalRun({ error: 'timed out after 300s' })), 'evals: a finished result counted as incomplete');
for (const bad of [undefined, { ...evalRun({}), partial: true, partialReason: 'auth_failed' }, evalRun({ error: 'exit 1: Not logged in' }), evalRun({ error: 'usage limit reached', graders: [] })]) {
  check(incomplete(bad), `evals: counted as complete: ${JSON.stringify(bad)}`);
}

// JSON files Claude Code or the installer read.
for (const f of ['settings.json', 'package.json', '.claude-plugin/marketplace.json', 'plugins/ingot/.claude-plugin/plugin.json', 'plugins/ingot-advice/.claude-plugin/plugin.json', 'plugins/ingot-advice/hooks/hooks.json']) {
  try { JSON.parse(fs.readFileSync(path.join(repo, f), 'utf8')); } catch (e) { problems.push(`${f} is not valid JSON: ${e.message}`); }
}

// Every plugin's marketplace is declared, and nothing is both shipped and retired.
const markets = new Set(lines('marketplaces.txt').map((l) => l.split(/\s+/)[0]));
for (const p of lines('plugins.txt')) check(markets.has(p.split('@')[1]), `plugins.txt: ${p} has no marketplace in marketplaces.txt`);
for (const p of lines('retired.txt')) check(!lines('plugins.txt').includes(p), `${p} is in both plugins.txt and retired.txt`);

// Both halves of Ingot are in the marketplace, at a folder that exists, and in the install list.
const market = JSON.parse(fs.readFileSync(path.join(repo, '.claude-plugin', 'marketplace.json'), 'utf8'));
for (const name of ['ingot', 'ingot-advice']) {
  const entry = market.plugins.find((p) => p.name === name);
  check(entry && fs.existsSync(path.join(repo, entry.source, '.claude-plugin', 'plugin.json')), `marketplace.json: ${name} is missing or its folder has no plugin.json`);
  check(lines('plugins.txt').includes(`${name}@ingot`), `plugins.txt: ${name}@ingot is missing`);
}
check(!fs.existsSync(path.join(repo, 'plugins', 'ingot', 'hooks')), 'the skills plugin has hooks; always-on parts belong in ingot-advice');
check(!fs.existsSync(path.join(repo, 'plugins', 'ingot-advice', 'skills')), 'the advice plugin has skills; commands belong in ingot');

// Advice library: every entry has a grade and sources, and every local link and #anchor resolves.
const lib = path.join(repo, 'plugins', 'ingot-advice', 'advice');
const anchor = (h) => h.toLowerCase().replace(/[^\w\- ]/g, '').trim().replace(/ /g, '-');
for (const f of fs.readdirSync(lib).filter((f) => f.endsWith('.md'))) {
  const text = fs.readFileSync(path.join(lib, f), 'utf8');
  for (const entry of f === 'README.md' ? [] : text.split(/^### /m).slice(1)) {
    const title = entry.split('\n')[0];
    check(/\*\*Grade:\*\* (solid|plausible|unproven|contradicted)/.test(entry), `advice/${f}: "${title}" has no valid grade`);
    check(/\*\*Sources:\*\* .*https?:\/\//.test(entry), `advice/${f}: "${title}" has no source link`);
  }
  for (const [, target, hash] of text.matchAll(/\]\(([\w.-]+\.md)(?:#([\w-]+))?\)/g)) {
    const dest = path.join(lib, target);
    if (!fs.existsSync(dest)) { problems.push(`advice/${f}: link to missing ${target}`); continue; }
    if (hash) check(fs.readFileSync(dest, 'utf8').split('\n').filter((l) => l.startsWith('#')).some((l) => anchor(l.replace(/^#+ /, '')) === hash), `advice/${f}: ${target}#${hash} has no such heading`);
  }
}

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
    check(!/^\[\w+\] /m.test(c) && c.includes(`Coaching is ${coach}:`) && (c.match(/Coaching is \w+:/g) ?? []).length === 1,
      `session hook (${surface}, ${coach}): not exactly this level's line`);
  }
}
check(hook('session-rules.mjs', ['SubagentStart'], {}).includes('## Working rules'), 'subagent hook: no rules');
// The rules name the advice library, and coaching finds the pack list in the skills plugin, both as real paths.
for (const [what, file] of [['advice library', 'README.md'], ['pack list', '']]) {
  const c = hook('session-rules.mjs', what === 'pack list' ? ['coach'] : [], { source: 'startup' });
  const p = what === 'pack list' ? c.match(/`([^`]*packs\.md)`/)?.[1] : c.match(/advice library \(`([^`]+)`/)?.[1];
  check(p && fs.existsSync(path.join(p, file)), `session hook: the ${what} path is missing or doesn't exist (${p})`);
}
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
// A rules file that can't be read is reported, not swallowed.
const broken = path.join(root, 'broken');
fs.cpSync(path.join(repo, 'plugins', 'ingot-advice'), broken, { recursive: true });
fs.rmSync(path.join(broken, 'rules.md'));
const bare = spawnSync(process.execPath, [path.join(broken, 'hooks', 'session-rules.mjs')], { cwd: tmp, input: '{}', encoding: 'utf8' }).stdout;
check(/Ingot could not load its rules \(.*rules\.md.*\/ingot:update/.test(bare), `session hook: a missing rules file was not reported: ${bare}`);
// Commits on no remote are counted on a fresh start, and only there.
const work = path.join(root, 'work'), remote = path.join(root, 'remote.git');
const git = (cwd, ...args) => spawnSync('git', ['-c', 'user.name=check', '-c', 'user.email=check@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' });
fs.mkdirSync(work);
git(root, 'init', '-q', '--bare', remote);
git(work, 'init', '-q');
git(work, 'commit', '-q', '--allow-empty', '-m', 'one');
const start = (source) => spawnSync(process.execPath, [path.join(hooks, 'session-rules.mjs'), 'coach'], { cwd: work, input: JSON.stringify({ source }), encoding: 'utf8', env: { ...process.env, HOME: home, USERPROFILE: home, INGOT_COACH: 'off', INGOT_STYLE: 'off' } }).stdout;
check(!start('startup').includes('Unpushed'), 'session hook: unpushed commits reported in a repo with no remote');
git(work, 'remote', 'add', 'origin', remote);
check(start('startup').includes('1 commit is on no remote'), 'session hook: no line for an unpushed commit');
check(!start('clear').includes('Unpushed'), 'session hook: unpushed line repeated after /clear');
git(work, 'push', '-q', 'origin', 'HEAD');
git(work, 'fetch', '-q');
check(!start('startup').includes('Unpushed'), 'session hook: unpushed line in a clean repo');
// Status script: git facts for every repo under a folder, the TODO's waiting-on lines, and no writes.
fs.writeFileSync(path.join(work, 'TODO.md'), '# Todo\n## Waiting on you\n- pick a colour\n## Later\n- not this\n');
const status = (dir) => spawnSync(process.execPath, [path.join(repo, 'plugins', 'ingot', 'skills', 'status', 'status.mjs'), dir], { encoding: 'utf8' }).stdout;
for (const dir of [work, root]) {
  const s = status(dir);
  check(/## work\nbranch: \S+\ndirty files: 1\ncommits on no remote: 0\nother worktrees: 0\nopen PRs:/.test(s), `status.mjs (${path.basename(dir)}): wrong facts: ${s}`);
  check(s.includes('- pick a colour') && !s.includes('not this'), 'status.mjs: wrong waiting-on lines');
}
// Model notes: from the transcript's latest reply, once per model, again after a switch or a fresh context.
const transcript = path.join(root, 'transcript.jsonl');
const reply = (model) => fs.appendFileSync(transcript, JSON.stringify({ type: 'assistant', message: { model } }) + '\n');
const sid = `check-${process.pid}`;
// The versions the notes are written for, read from their headings; the cases below follow them.
const noted = Object.fromEntries(['fable', 'opus', 'sonnet'].map((f) => {
  const v = fs.readFileSync(path.join(repo, 'plugins', 'ingot-advice', 'models', `${f}.md`), 'utf8').match(/^## On \w+ (\d+\.\d+)$/m)?.[1];
  check(v, `models/${f}.md: the heading must name the model version, e.g. "## On Opus 5.5"`);
  return [f, v ?? '0.0'];
}));
const id = (f, v = noted[f]) => `claude-${f}-${v.replace('.', '-')}`;
const newer = (f) => noted[f].replace(/\d+$/, (n) => +n + 1);
const notes = (env) => hook('model-notes.mjs', [], { session_id: sid, transcript_path: transcript }, { ANTHROPIC_MODEL: '', ...env });
const onFable = `## On Fable ${noted.fable}`, onOpus = `## On Opus ${noted.opus}`;
check(notes({ ANTHROPIC_MODEL: id('fable') }).includes(onFable), 'model notes: none from the configured model on the first prompt');
check(!notes({ ANTHROPIC_MODEL: id('fable') }), 'model notes: repeated for the same model');
reply(`${id('opus')}-20260101`);
check(notes().includes(onOpus), 'model notes: none after switching to Opus');
reply('<synthetic>');
check(!notes(), 'model notes: a synthetic entry counted as a model switch');
hook('session-rules.mjs', [], { source: 'compact', session_id: sid });
check(notes().includes(onOpus), 'model notes: not added again after /compact');
reply(id('opus', newer('opus')));
check(!notes(), 'model notes: a newer model got the notes written for an older one');
reply('claude-haiku-5-5');
check(!notes(), 'model notes: notes for a model that has none');
const sid2 = `${sid}-b`, notes2 = () => hook('model-notes.mjs', [], { session_id: sid2, transcript_path: path.join(root, 'none.jsonl') }, { ANTHROPIC_MODEL: '' });
const first = notes2();
check(first.includes(onFable) && first.includes(onOpus) && first.includes('version you are'), 'model notes: an unknown model did not get every labeled section');
fs.writeFileSync(path.join(root, 'none.jsonl'), JSON.stringify({ message: { model: id('opus') } }) + '\n');
check(!notes2(), 'model notes: repeated once the model became known after the all-models notes');
fs.rmSync(path.join(os.tmpdir(), `ingot-model-${sid2}`), { force: true });
fs.rmSync(path.join(os.tmpdir(), `ingot-model-${sid}`), { force: true });
// Guard: every pattern needs a command it asks about and a look-alike it stays silent on. ps: = the PowerShell tool.
const ASK = [
  'git push -f', 'git push --force origin main', 'git -C x push -f', 'git push origin +main', 'cd a && git push -uf origin x', 'git --no-pager -c a=b push --force',
  'git reset --hard HEAD~1', 'ssh box "cd /srv/app && git reset --hard origin/main"', 'bash -c "git reset --hard"', 'echo "$(git reset --hard)"',
  'git clean -fd', 'git clean --force', 'git checkout .', 'git checkout -- .', 'git restore .', 'git restore --staged --worktree .',
  'git branch -D old', 'git branch --delete --force old', 'git commit --no-verify -m x', 'git commit -n -m x', 'git push --no-verify',
  'docker volume rm data', 'docker volume prune -f', 'podman volume rm data', 'sudo docker system prune -af', 'docker compose down -v', 'docker-compose -f a.yml down --volumes', 'docker --context prod volume rm x',
  'psql -c "DROP DATABASE app"', 'mysql -e "drop schema app"', 'echo "DROP TABLE users;" | docker exec -i db psql -U app', 'docker exec db psql -c "TRUNCATE TABLE logs"',
  'psql app <<EOF\nDROP TABLE users;\nEOF', 'ssh box "psql -c \'DROP TABLE users\'"', 'dropdb app', 'sudo -u postgres dropdb app',
  'mkfs.ext4 /dev/sdb1', 'sudo mkfs -t ext4 /dev/sdb', 'dd if=img.iso of=/dev/sda bs=4M',
  'rm -rf /', 'rm -rf ~', 'rm -rf "$HOME"', 'sudo rm -rf /var', 'rm -fr /home/someone', 'rm -rf ..', 'rm -rf ../other', 'rm -rf *', 'rm -rf ./*', 'rm -r -f "$BUILD_DIR"', 'rm --recursive /c/', 'ssh box rm -rf /srv/app/cache', "ssh box 'sudo rm -rf old'",
  'ps:Remove-Item -Recurse -Force C:\\', 'ps:Remove-Item $target -Recurse', 'ps:rm -r ..\\old', 'ps:cmd /c "rd /s /q D:\\"', 'ps:powershell -NoProfile -Command "git reset --hard"',
  'cat .env', 'head -n 5 app/.env.production', 'ps:Get-Content .\\.env', 'grep KEY .env', 'cat ~/.cloudflared/1234.json', 'sudo cat /etc/cloudflared/cert.pem', 'cloudflared tunnel token web', 'ssh box cat /srv/app/.env',
  'sudo -n rm -rf /', 'sudo -iu postgres psql -c "DROP TABLE users"', 'psql -c "TRUNCATE users"', 'cmd //c "rd //s //q D:\\\\"', 'rm -rf //', 'git push -f && echo "$(sed "s/)//" f)"',
  'ssh box -p 22 "git reset --hard"', "ssh box bash -s <<'EOF'\ndocker volume prune -f\nEOF", "cat <<'EOF' | ssh box bash\ngit reset --hard\nEOF", 'echo "git push -f" | bash',
  'ps:$x = git reset --hard', 'ps:Remove-Item -Recurse:$true ~', 'ps:1..2 | ForEach-Object { docker volume rm $_ }',
];
const SILENT = [
  'git push', 'git push --force-with-lease', 'git push -u origin x', 'git reset --soft HEAD~1', 'git reset HEAD file', 'git clean -n', 'git clean -nfd', 'git checkout -b fix', 'git checkout ./src/a.js', 'git restore --staged .', 'git restore src/a.js', 'git branch -d old',
  'git commit -m "explain why git reset --hard and DROP TABLE are risky"', 'git commit -am "--no-verify"', 'git commit -m "$(cat <<\'EOF\'\nDon\'t run rm -rf / or git push -f\nEOF\n)"', 'git log --grep "reset --hard"',
  'grep -rn "push --force" .', 'rg "DROP TABLE" src', 'echo "git push -f"', 'echo \'rm -rf /\' > notes.txt', '# git reset --hard',
  'docker volume ls', 'docker system df', 'docker compose down', 'docker compose up -d', 'docker rm -v old',
  'echo "DROP TABLE x" > migrate.sql', 'psql -c "select * from truncated"', 'grep -rn "DROP TABLE" src | grep mysql',
  'dd if=a.img of=b.img', 'dd if=/dev/zero of=/dev/null count=1',
  'rm -rf node_modules', 'rm -rf ./dist build', 'rm -rf /tmp/build-1', 'rm -f *.log', 'rm -r src/old', 'ps:Remove-Item -Recurse -Force .\\dist', 'ps:Remove-Item $file', 'find . -name __pycache__ -exec rm -rf {} +',
  'cat .env.example', 'cat src/env.js', 'grep -c KEY .env', 'grep "process.env" src/a.js', 'cp .env.example .env', 'cat .env > .env.bak', 'ls ~/.cloudflared', 'cat ~/.cloudflared/config.yml',
  'git commit -m"new thing"', 'git commit -uno -m x', 'rm -rf dist 2>$LOG', 'ps:Remove-Item dist -Recurse 2>$null', 'ps:Remove-Item .\\dist -Recurse -ErrorAction $pref', 'cat src/.env.d.ts',
  "ssh box 'cat > /srv/x.sh' <<'EOF'\nrm -rf /old\nEOF", "cat > a.md <<'MY-END'\ngit push -f\nMY-END", 'echo "$(echo ")")"', "echo $'it\\'s'", 'echo "git push -f" | tee notes',
];
const guard = (input, env = {}) => spawnSync(process.execPath, [path.join(hooks, 'guard.mjs')], { input, encoding: 'utf8', env: { ...process.env, INGOT_GUARD: '', ...env } });
const bash = (c) => JSON.stringify({ tool_name: c.startsWith('ps:') ? 'PowerShell' : 'Bash', tool_input: { command: c.replace(/^ps:/, '') } });
for (const c of ASK) {
  const out = guard(bash(c)).stdout;
  let d = {};
  try { d = JSON.parse(out).hookSpecificOutput; } catch {}
  check(d.permissionDecision === 'ask' && /^Ingot guard: [^\n]+; safer: [^\n]+\.$/.test(d.permissionDecisionReason), `guard: did not ask about ${JSON.stringify(c)}`);
}
for (const c of SILENT) {
  const r = guard(bash(c));
  check(r.status === 0 && !r.stdout && !r.stderr, `guard: not silent on ${JSON.stringify(c)}: ${r.stdout}${r.stderr}`);
}
for (const bad of ['not json', 'a\nb',  bash('echo "unclosed')]) {
  const r = guard(bad);
  check(r.status === 0 && !r.stdout && r.stderr.trim().split('\n').length === 1, 'guard: a parse error must allow the command and write one stderr line');
}
check(!guard(bash('git push -f'), { INGOT_GUARD: 'off' }).stdout, 'guard: INGOT_GUARD=off did not disable it');

// Every command string in hooks.json, run by a real shell the way Claude Code does (Git Bash, or PowerShell where there is
// none), from a plugin folder whose path has spaces: valid JSON or silence.
const spaced = path.join(root, 'plugin cache with spaces', 'ingot advice');
fs.cpSync(path.join(repo, 'plugins', 'ingot-advice'), spaced, { recursive: true });
const gitBash = process.platform === 'win32' && spawnSync('git', ['--exec-path'], { encoding: 'utf8' }).stdout?.trim().replace(/(mingw\d+|ucrt64|clang\w+)[\\/].*$/, 'bin/bash.exe');
const shells = process.platform === 'win32' ? [[gitBash, '-c'], ['powershell', '-NoProfile', '-Command']] : [['/bin/sh', '-c']];
const stdin = JSON.stringify({ source: 'startup', session_id: `check-cmd-${process.pid}`, tool_name: 'Bash', tool_input: { command: 'git push -f', file_path: path.join(tmp, 'SUMMARY.md') }, tool_response: { type: 'create' } });
for (const [event, groups] of Object.entries(JSON.parse(fs.readFileSync(path.join(hooks, 'hooks.json'), 'utf8')).hooks)) {
  for (const { command } of groups.flatMap((g) => g.hooks)) {
    for (const [shell, ...flags] of shells) {
      const r = spawnSync(shell, [...flags, command.replaceAll('${CLAUDE_PLUGIN_ROOT}', spaced)], { cwd: tmp, input: stdin, encoding: 'utf8', env: { ...process.env, HOME: home, USERPROFILE: home, CLAUDE_PLUGIN_ROOT: spaced, INGOT_GUARD: '' } });
      let ok = r.status === 0 && !r.stderr?.trim();
      if (ok && r.stdout.trim()) try { ok = JSON.parse(r.stdout).hookSpecificOutput.hookEventName === event; } catch { ok = false; }
      check(ok, `hooks.json ${event} in ${path.basename(shell)}: ${command} gave status ${r.status} ${r.stderr || r.stdout || r.error}`);
    }
  }
}
fs.rmSync(path.join(os.tmpdir(), `ingot-model-check-cmd-${process.pid}`), { force: true });
// No SessionStart output may near Claude Code's 10,000-character cap, in any category, style and coaching combination.
const subsets = (all) => all.reduce((sets, c) => [...sets, ...sets.map((s) => [...s, c])], [[]]);
const sizes = { rules: 0, coach: 0 };
const longest = (part, env) => {
  for (const surface of ['cli', 'claude-desktop']) {
    const c = hook('session-rules.mjs', part === 'coach' ? ['coach'] : [], { source: 'startup' }, { CLAUDE_CODE_ENTRYPOINT: surface, ...env });
    sizes[part] = Math.max(sizes[part], c.length);
  }
};
for (const cats of subsets(['coding', 'content', 'agentic', 'research'])) longest('rules', { INGOT_CATEGORY: cats.join(',') || 'none' });
for (const style of ['off', 'lite', 'core']) for (const coach of ['off', 'light', 'full', 'extra']) longest('coach', { INGOT_STYLE: style, INGOT_COACH: coach });
for (const [part, size] of Object.entries(sizes)) check(size > 0 && size <= 9000, `session hook (${part}): the longest output is ${size} characters, the limit is 9,000`);
fs.rmSync(root, { recursive: true, force: true });

if (problems.length) {
  console.log(`${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`Model notes are written for ${Object.entries(noted).map(([f, v]) => `${f} ${v}`).join(', ')}; /maintain refreshes them when a newer model ships.`);
console.log('All checks passed.');
