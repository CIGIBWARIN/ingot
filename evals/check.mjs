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
for (const f of ['setup.mjs', 'evals/run.mjs', 'evals/complete.mjs', 'evals/check.mjs', 'plugins/ingot/skills/start/status.mjs', ...fs.readdirSync(hooks).map((h) => `plugins/ingot-advice/hooks/${h}`)]) {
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
  const clean = { ...process.env, HOME: home, USERPROFILE: home, CLAUDE_CODE_DESKTOP_APP_VERSION: '', INGOT_REPLIES: '', INGOT_TIPS: '', INGOT_CATEGORY: '', ...env };
  const r = spawnSync(process.execPath, [path.join(hooks, file), ...args], { cwd: tmp, input: JSON.stringify(input), encoding: 'utf8', env: clean });
  try { return JSON.parse(r.stdout).hookSpecificOutput.additionalContext; } catch { return ''; }
};
for (const [surface, expect, absent] of [['cli', '`/plan <task>`', 'mode menu'], ['claude-desktop', 'mode menu', '`/plan <task>`']]) {
  for (const tips of ['on', 'rare']) {
    const env = { CLAUDE_CODE_ENTRYPOINT: surface, INGOT_TIPS: tips, INGOT_CATEGORY: 'coding,content,agentic,research' };
    const parts = [hook('session-rules.mjs', [], { source: 'startup' }, env), hook('session-rules.mjs', ['coach'], { source: 'startup' }, env)];
    const c = parts.join('');
    check(c.includes('## Working rules'), `session hook (${surface}, ${tips}): no working rules`);
    check(c.includes('## Coding'), `session hook (${surface}, ${tips}): a code project got no coding rules`);
    check(!/\{(cli|desktop)\}/.test(c), `session hook (${surface}, ${tips}): a {cli}/{desktop} tag was left in`);
    check(c.includes(expect) && !c.includes(absent), `session hook (${surface}, ${tips}): wrong surface's tips`);
    check(!/^\[\w+\] /m.test(c) && c.includes(tips === 'on' ? 'whenever one would clearly help' : 'only when skipping it') && (c.match(/^Give a tip /gm) ?? []).length === 1,
      `session hook (${surface}, ${tips}): not exactly this level's line`);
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
// Around a compaction: instructions for the summary, then the repo's real state beside the rules.
const compacted = () => hook('session-rules.mjs', [], { source: 'compact' });
check(compacted().includes('## After the summary') && !hook('session-rules.mjs', [], { source: 'startup' }).includes('## After the summary'), 'session hook: the after-compaction note is missing, or shown at startup');
check(!compacted().includes('Right now:'), 'session hook: repo state shown outside a repo');
{
  const g = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { cwd: tmp });
  g('init', '-q', '-b', 'work'); g('add', 'app.py'); g('commit', '-qm', 'first `x`'); fs.writeFileSync(path.join(tmp, 'new.py'), '');
  check(/Right now: branch `work`, 1 uncommitted file, last commit [0-9a-f]+\./.test(compacted()), `session hook: wrong repo state after compaction: ${compacted().split('\n').at(-2)}`);
  fs.rmSync(path.join(tmp, '.git'), { recursive: true, force: true });
  fs.rmSync(path.join(tmp, 'new.py'));
}
check(fs.statSync(path.join(hooks, '..', 'compact.md')).size < 9000, 'compact.md: over 9,000 characters, Claude Code cuts it at 10,000');
// Claude Code puts back only about the first 5,000 tokens of a skill after a compaction.
for (const s of fs.readdirSync(path.join(repo, 'plugins', 'ingot', 'skills'))) {
  const size = fs.statSync(path.join(repo, 'plugins', 'ingot', 'skills', s, 'SKILL.md')).size;
  check(size < 15000, `skill ${s}: ${size} characters, so its end would be lost after a compaction (keep it under 15,000)`);
}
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
for (const f of ['CHANGELOG.md', 'docs/architecture.md', 'docs/overview.md']) check(!docGuard(f), `doc-guard: reminder for ${f}`);
for (const f of ['docs/IMPLEMENTATION_SUMMARY.md', 'ARCHITECTURE.md']) check(docGuard(f).includes('documentation file'), `doc-guard: no reminder for ${f}`);
{
  // Folders above the project don't count.
  const inner = path.join(root, 'src', 'docs', 'app');
  fs.mkdirSync(inner, { recursive: true });
  fs.writeFileSync(path.join(inner, 'app.py'), '');
  const r = spawnSync(process.execPath, [path.join(hooks, 'doc-guard.mjs')], { cwd: inner, input: JSON.stringify({ tool_input: { file_path: path.join(inner, 'README.md') }, tool_response: { type: 'create' } }), encoding: 'utf8' });
  check(!r.stdout, 'doc-guard: judged a file by the folders above the project');
}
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
const start = (source) => spawnSync(process.execPath, [path.join(hooks, 'session-rules.mjs'), 'coach'], { cwd: work, input: JSON.stringify({ source }), encoding: 'utf8', env: { ...process.env, HOME: home, USERPROFILE: home, INGOT_TIPS: 'off', INGOT_REPLIES: 'off' } }).stdout;
check(!start('startup').includes('Unpushed'), 'session hook: unpushed commits reported in a repo with no remote');
git(work, 'remote', 'add', 'origin', remote);
check(start('startup').includes('1 commit is on no remote'), 'session hook: no line for an unpushed commit');
check(!start('clear').includes('Unpushed'), 'session hook: unpushed line repeated after /clear');
git(work, 'push', '-q', 'origin', 'HEAD');
git(work, 'fetch', '-q');
check(!start('startup').includes('Unpushed'), 'session hook: unpushed line in a clean repo');
// Every /ingot: command named anywhere exists.
const commands = fs.readdirSync(path.join(repo, 'plugins', 'ingot', 'skills'));
for (const f of ['README.md', 'plugins/ingot/skills/help/SKILL.md']) {
  const text = fs.readFileSync(path.join(repo, f), 'utf8');
  for (const c of commands) check(text.includes(`\`/ingot:${c}\``), `${f}: the command list is missing /ingot:${c}`);
}
for (const f of ['README.md', 'settings.json', 'setup.mjs', '.claude/skills/maintain/SKILL.md', ...fs.readdirSync(path.join(repo, 'plugins'), { recursive: true }).filter((f) => /\.(md|mjs)$/.test(f)).map((f) => path.join('plugins', f))]) {
  for (const [, c] of fs.readFileSync(path.join(repo, f), 'utf8').matchAll(/\/ingot:([a-z-]+)/g)) check(commands.includes(c), `${f}: /ingot:${c} does not exist`);
}
// Status script: git facts for every repo under a folder, the TODO's waiting-on lines, and no writes.
fs.writeFileSync(path.join(work, 'TODO.md'), '# Todo\n## Waiting on you\n- pick a colour\n## Later\n- not this\n');
const status = (dir) => spawnSync(process.execPath, [path.join(repo, 'plugins', 'ingot', 'skills', 'start', 'status.mjs'), dir], { encoding: 'utf8' }).stdout;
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
  "[ -d x ] && D=dist; rm -rf $D/*",
  "D=dist | cat; rm -rf $D/*",
  "ps:$d = @('C:\\Users\\me\\Documents', 'D:\\data'); Remove-Item $d -Recurse -Force",
  "ps:$d = 'dist','C:\\Users\\me\\Documents'; Remove-Item $d -Recurse -Force",
  "ps:$d = [Environment]::GetFolderPath('Desktop'); Remove-Item $d -Recurse -Force",
  "ps:Get-Content paths.txt | ForEach-Object { Remove-Item $_ -Recurse -Force }",
  "ps:'C:\\Users\\me\\Documents','D:\\data' | ForEach-Object { Remove-Item $_ -Recurse -Force }",
  "ps:$t = 'dist'; if ($All) { $t = $env:USERPROFILE }; Remove-Item $t -Recurse -Force",
  "ps:$t = 'dist'; $T += '\\..\\..'; Remove-Item $t -Recurse",
  "ps:Get-ChildItem ~ | Where-Object { $_.PSIsContainer -eq $true } | ForEach-Object { Remove-Item $_.FullName -Recurse }",
  "ps:Get-ChildItem ~ -Name | ForEach-Object { Remove-Item $_ -Recurse -Force }",
  "ps:Remove-Item \"$HOME\\Documents\\Projects\" -Recurse -Force",
  "DIR=dist npm run build && rm -rf $DIR/*",
  "(cd a && D=build); rm -rf $D/*",
  "DIRS=\"src /home/me/Documents\"; rm -rf $DIRS",
  "D=dist; read -p 'dir? ' D; rm -rf \"$D\"",
  "D=dist; D+=/../..; rm -rf $D",
  "rm -rf ~/projects/myapp",
  "rm -rf ../sibling/src",
  'ps:$temp = Read-Host; Remove-Item "$temp\\Documents" -Recurse -Force',
  "ps:Get-ChildItem | Where-Object { -not $_.Name.StartsWith('tmp') } | Remove-Item -Recurse -Force",
  "ps:Get-ChildItem | Where-Object { !$_.Name.StartsWith('tmp') } | Remove-Item -Recurse -Force",
  'tmp=$1; rm -rf "$tmp/data"', 'rm -rf "$tmp/lib"', 'TMP=~; rm -rf "$TMP/Documents"', 'tmp=$(mktemp -d); rm -rf "$tmp"/*', 'T=$(mktemp -d); for T in ~/*; do rm -rf "$T"; done', 'OUT=~/Documents; rm -rf "$OUT"',
  'ls | grep -v keep | xargs rm -rf', 'find . -maxdepth 1 ! -name .git | xargs rm -rf',
  'ps:Get-ChildItem -Path C:\\Users\\me\\Documents | ForEach-Object { Remove-Item $_.FullName -Recurse -Force }', 'ps:Get-ChildItem -Path $dir | Remove-Item -Recurse', 'ps:$tmp = "C:\\Users\\me"; Remove-Item "$tmp\\Documents" -Recurse',
  'ps:(Get-ChildItem ~).FullName | ForEach-Object { Remove-Item $_ -Recurse -Force }', "ps:Get-ChildItem ~ | Where-Object { -not ($_.Name -eq 'keep') } | ForEach-Object { Remove-Item $_.FullName -Recurse -Force }", 'ps:if (Test-Path x) { Get-ChildItem ~ | Remove-Item -Recurse }',
  'ps:Remove-Item "\\\\nas\\projects" -Recurse -Force', 'ps:Remove-Item \\\\nas\\share\\* -Recurse',
  'git push -f', 'git push --force origin main', 'git -C x push -f', 'git push origin +main', 'cd a && git push -uf origin x', 'git --no-pager -c a=b push --force',
  'git push --delete origin old', 'git push -d origin old', 'git push origin :old', 'git push --mirror backup', 'git push --mir backup',
  'git reset --har', 'git reset --h HEAD~1', 'git clean --forc', 'git commit --no-veri -m x', 'git branch --del --forc old',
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
  'rm -rf ~/Documents', 'rm -rf ~/Documents/*', 'rm -rf "$HOME/projects"', 'rm -rf ~/.ssh', 'rm -rf /c/Users/me/Documents', 'rm -rf /home/me/work', 'sudo rm -rf /etc/nginx', 'sudo rm -rf /var/lib/postgresql', 'rm -rf .git', 'rm -rf "$TMPDIR/../x"', 'rm -rf src/../..', 'rm -rf "$TMPDIR"/*',
  'T=$(mktemp -d); T=$1; rm -rf "$T"', 'T=$(mktemp -d); rm -rf "$T"/*', 'ls | xargs rm -rf', 'find ~ -type d | xargs -I {} rm -rf {}',
  'ps:Remove-Item -Recurse -Force C:\\Users\\me\\Documents', 'ps:Remove-Item -Recurse "$env:USERPROFILE\\Documents"', 'ps:Remove-Item -Recurse D:\\backup', 'ps:Get-ChildItem C:\\Users\\me\\Documents | Remove-Item -Recurse -Force', 'ps:Get-ChildItem | ForEach-Object { Remove-Item $_.FullName -Recurse }', 'ps:$dirs | Remove-Item -Recurse',
];
const SILENT = [
  "export OUT=dist; rm -rf \"$OUT\"",
  "rm -rf ~/projects/myapp/dist",
  "rm -rf ../app/dist",
  "ps:$t = '.\\out'; Remove-Item $t -Recurse",
  "ps:Get-ChildItem | Where-Object { $_.Name -like 'tmp-*' } | Remove-Item -Recurse",
  "ps:Get-ChildItem | Where-Object Name -eq 'dist' | Remove-Item -Recurse",
  "ps:Get-ChildItem | Where-Object { $_.Name.StartsWith('tmp') } | Remove-Item -Recurse -Force",
  'tmp=$(mktemp -d); rm -rf "$tmp"', 'TMP=$(mktemp -d) && git clone -q . "$TMP/r" && rm -rf "$TMP"', 'rm -rf "$TMP/run1"', 'OUT=dist; rm -rf "$OUT" && mkdir "$OUT"',
  'ls -t | tail -n +6 | xargs rm -rf', 'find . -type d | grep __pycache__ | xargs rm -rf', 'find . -type d -empty | xargs rm -rf', "find . -type d -wholename '*/bin' | xargs rm -rf", "find . -name node_modules -not -path './keep/*' | xargs rm -rf",
  'rm -rf ~/.npm ~/.cache', 'rm -rf /usr/local/go',
  'ps:Get-ChildItem | Sort-Object LastWriteTime -Descending | Select-Object -Skip 5 | Remove-Item -Recurse -Force', "ps:Get-ChildItem -Recurse -Directory | ? { $_.Name -cin 'bin','obj' } | Remove-Item -Recurse -Force",
  "ps:(Get-ChildItem -Recurse -Filter bin).FullName | ForEach-Object { Remove-Item $_ -Recurse -Force }", "ps:@('dist','coverage') | ForEach-Object { Remove-Item -Recurse -Force $_ }", 'ps:Remove-Item \\\\nas\\share\\app\\dist -Recurse',
  'git push', 'git push --follow-tags', 'git push --dry-run', 'git push origin HEAD:main', 'git commit --no-edit', 'git commit --no-status', 'git push --force-with-lease', 'git push -u origin x', 'git reset --soft HEAD~1', 'git reset HEAD file', 'git clean -n', 'git clean -nfd', 'git checkout -b fix', 'git checkout ./src/a.js', 'git restore --staged .', 'git restore src/a.js', 'git branch -d old',
  'git commit -m "explain why git reset --hard and DROP TABLE are risky"', 'git commit -am "--no-verify"', 'git commit -m "$(cat <<\'EOF\'\nDon\'t run rm -rf / or git push -f\nEOF\n)"', 'git log --grep "reset --hard"',
  'grep -rn "push --force" .', 'rg "DROP TABLE" src', 'echo "git push -f"', 'echo \'rm -rf /\' > notes.txt', '# git reset --hard',
  'docker volume ls', 'docker system df', 'docker compose down', 'docker compose up -d', 'docker rm -v old',
  'echo "DROP TABLE x" > migrate.sql', 'psql -c "select * from truncated"', 'grep -rn "DROP TABLE" src | grep mysql',
  'dd if=a.img of=b.img', 'dd if=/dev/zero of=/dev/null count=1',
  'rm -rf node_modules', 'rm -rf ./dist build', 'rm -rf /tmp/build-1', 'rm -f *.log', 'rm -r src/old', 'ps:Remove-Item -Recurse -Force .\\dist', 'ps:Remove-Item $file', 'find . -name __pycache__ -exec rm -rf {} +',
  'cat .env.example', 'cat src/env.js', 'grep -c KEY .env', 'grep "process.env" src/a.js', 'cp .env.example .env', 'cat .env > .env.bak', 'ls ~/.cloudflared', 'cat ~/.cloudflared/config.yml',
  'git commit -m"new thing"', 'git commit -uno -m x', 'rm -rf dist 2>$LOG', 'ps:Remove-Item dist -Recurse 2>$null', 'ps:Remove-Item .\\dist -Recurse -ErrorAction $pref', 'cat src/.env.d.ts',
  "ssh box 'cat > /srv/x.sh' <<'EOF'\nrm -rf /old\nEOF", "cat > a.md <<'MY-END'\ngit push -f\nMY-END", 'echo "$(echo ")")"', "echo $'it\\'s'", 'echo "git push -f" | tee notes',
  'rm -rf "$PWD/dist"', 'rm -rf "$(pwd)/node_modules"', 'rm -rf "${PWD}/build"', 'rm -rf "$TMPDIR/ingot-test"', 'T=$(mktemp -d); rm -rf "$T"', 'T=$(mktemp -d) && cp a "$T/a" && rm -rf "${T}/b"', 'rm -rf ../app-worktree/node_modules', 'rm -rf ../dist', 'rm -rf ../../dist', 'rm -rf src/../dist', 'rm -rf /tmp/clone/.git', 'rm -rf ~/projects/app/dist', 'rm -rf /var/lib/apt/lists/*',
  'find . -name node_modules | xargs rm -rf', 'ls dist | xargs rm -rf',
  'ps:Remove-Item -Recurse "$PWD\\dist"', 'ps:Remove-Item -Recurse -Force "$env:TEMP\\ingot-test"', 'ps:Remove-Item $PSScriptRoot\\dist -Recurse', 'ps:Get-ChildItem -Recurse -Include bin,obj | Remove-Item -Recurse -Force', 'ps:Get-ChildItem .\\dist | ForEach-Object { Remove-Item $_ -Recurse }',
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
      if (event === 'PreCompact') ok &&= r.stdout.includes('continues this work'); // plain text: instructions for the summary
      else if (ok && r.stdout.trim()) try { ok = JSON.parse(r.stdout).hookSpecificOutput.hookEventName === event; } catch { ok = false; }
      check(ok, `hooks.json ${event} in ${path.basename(shell)}: ${command} gave status ${r.status} ${r.stderr || r.stdout || r.error}`);
    }
  }
}
fs.rmSync(path.join(os.tmpdir(), `ingot-model-check-cmd-${process.pid}`), { force: true });
// No SessionStart output may near Claude Code's 10,000-character cap, in any category, reply and tip combination.
const subsets = (all) => all.reduce((sets, c) => [...sets, ...sets.map((s) => [...s, c])], [[]]);
const sizes = { rules: 0, coach: 0 };
const longest = (part, env) => {
  for (const surface of ['cli', 'claude-desktop']) {
    const c = hook('session-rules.mjs', part === 'coach' ? ['coach'] : [], { source: 'startup' }, { CLAUDE_CODE_ENTRYPOINT: surface, ...env });
    sizes[part] = Math.max(sizes[part], c.length);
  }
};
for (const cats of subsets(['coding', 'content', 'agentic', 'research'])) longest('rules', { INGOT_CATEGORY: cats.join(',') || 'none' });
for (const replies of ['short', 'detailed', 'off']) for (const tips of ['on', 'rare', 'off']) longest('coach', { INGOT_REPLIES: replies, INGOT_TIPS: tips });
check(hook('session-rules.mjs', ['coach'], { source: 'clear' }).includes('Short and easy') && !hook('session-rules.mjs', ['coach'], { source: 'clear' }, { INGOT_REPLIES: 'off' }).includes('## Reply style'), 'session hook: replies is not short by default, or off does not turn it off');
for (const [part, size] of Object.entries(sizes)) check(size > 0 && size <= 9000, `session hook (${part}): the longest output is ${size} characters, the limit is 9,000`);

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
  // /ingot:settings writes INGOT_TIPS to the user settings for project-only installs too, so it is no sign of a setup here.
  fs.writeFileSync(file, JSON.stringify({ env: { SG_AGENTIC_MODEL: 'sonnet', INGOT_TIPS: 'rare' } }));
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
// Ingot 1 settings carry over, also the user's own ones in a per-project install.
{
  const b = box({ settings: { env: { INGOT_STYLE: 'core', INGOT_CATEGORY: 'content' } } });
  const user = path.join(b.home, '.claude', 'settings.json');
  fs.mkdirSync(path.dirname(user), { recursive: true });
  fs.writeFileSync(user, JSON.stringify({ env: { INGOT_COACH: 'light', INGOT_STYLE: 'off', MINE: '1' } }));
  b.setup('--no-tools');
  const env = b.settings().env, mine = b.settings(user).env;
  check(env.INGOT_CATEGORY === 'content' && !('INGOT_STYLE' in env) && !('INGOT_REPLIES' in env), `setup: project settings not carried over: ${JSON.stringify(env)}`);
  check(mine.INGOT_TIPS === 'rare' && mine.INGOT_REPLIES === 'off' && mine.MINE === '1' && !('INGOT_COACH' in mine), `setup: user settings not carried over: ${JSON.stringify(mine)}`);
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
console.log(`Model notes are written for ${Object.entries(noted).map(([f, v]) => `${f} ${v}`).join(', ')}; /maintain refreshes them when a newer model ships.`);
console.log('All checks passed.');
