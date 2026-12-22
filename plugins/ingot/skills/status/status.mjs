#!/usr/bin/env node
// Read-only work status for one repo, or every repo directly under a folder: node status.mjs [folder]
// It never fetches, pushes, deletes or writes, and finishes within about 15 seconds.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';

const deadline = Date.now() + 14000;
// Resolves to the command's output, or null if it failed or ran out of time.
const run = (cmd, args, cwd) => new Promise((done) => {
  const env = { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', GH_PROMPT_DISABLED: '1' };
  const timeout = Math.max(1000, deadline - Date.now());
  execFile(cmd, args, { cwd, env, timeout, windowsHide: true, maxBuffer: 8 << 20 }, (err, out) => done(err ? null : out.replace(/\s+$/, '')));
});
const count = (out) => (out === null ? 'unknown' : out.split('\n').filter(Boolean).length);

function checks(rollup = []) {
  const states = rollup.map((c) => (c.conclusion || c.state || c.status || '').toUpperCase());
  if (!states.length) return 'no checks';
  if (states.some((s) => /FAILURE|ERROR|TIMED_OUT|CANCELLED|ACTION_REQUIRED/.test(s))) return 'checks failing';
  return states.every((s) => /^(SUCCESS|NEUTRAL|SKIPPED)$/.test(s)) ? 'checks passing' : 'checks pending';
}

// The first lines under a "waiting on ..." heading in the project's TODO file.
function waiting(dir) {
  for (const f of ['docs/TODO.md', 'TODO.md']) {
    let lines;
    try { lines = fs.readFileSync(path.join(dir, f), 'utf8').split(/\r?\n/); } catch { continue; }
    const at = lines.findIndex((l) => /^#{1,6}\s.*waiting on/i.test(l));
    if (at < 0) continue;
    const end = lines.slice(at + 1).findIndex((l) => /^#{1,6}\s/.test(l));
    const body = lines.slice(at + 1, end < 0 ? undefined : at + 1 + end).filter((l) => l.trim()).slice(0, 5);
    if (body.length) return [`${f}, ${lines[at].replace(/^#+\s*/, '')}:`, ...body.map((l) => `  ${l.trim().slice(0, 160)}`)];
  }
  return [];
}

async function report(dir) {
  const git = (...args) => run('git', args, dir);
  const [branch, dirty, remotes, unpushed, trees] = await Promise.all([
    git('branch', '--show-current'), git('status', '--porcelain'), git('remote'),
    git('log', '--branches', '--not', '--remotes', '--format=%h'), git('worktree', 'list', '--porcelain'),
  ]);
  const out = [`## ${path.basename(dir)}`, `branch: ${branch === null ? 'unknown' : branch || '(detached)'}`,
    `dirty files: ${count(dirty)}`, `commits on no remote: ${remotes === '' ? 'this repo has no remote' : count(unpushed)}`];
  // The first block is the main checkout itself.
  const extra = (trees ?? '').split(/\n\n/).slice(1).map((b) => `  ${b.match(/^worktree (.*)/m)?.[1]} (${b.match(/^branch refs\/heads\/(.*)/m)?.[1] ?? 'detached'})`);
  out.push(`other worktrees: ${trees === null ? 'unknown' : extra.length}`, ...extra.slice(0, 5));
  if (remotes) {
    const json = await run('gh', ['pr', 'list', '--state', 'open', '--limit', '10', '--json', 'number,title,isDraft,statusCheckRollup'], dir);
    let prs = null;
    try { prs = JSON.parse(json); } catch {}
    if (!prs) out.push('open PRs: PR state unknown (gh failed)');
    else out.push(`open PRs: ${prs.length}${prs.length === 10 ? ' or more' : ''}`, ...prs.map((p) => `  #${p.number} ${p.title}${p.isDraft ? ' (draft)' : ''}: ${checks(p.statusCheckRollup)}`));
  }
  return [...out, ...waiting(dir)].join('\n');
}

const start = path.resolve(process.argv[2] ?? '.');
const top = await run('git', ['rev-parse', '--show-toplevel'], start);
let repos = top ? [path.resolve(top)] : [];
if (!repos.length) {
  try {
    repos = fs.readdirSync(start, { withFileTypes: true }).filter((d) => d.isDirectory())
      .map((d) => path.join(start, d.name)).filter((d) => fs.existsSync(path.join(d, '.git')));
  } catch {}
}
console.log(repos.length ? (await Promise.all(repos.map(report))).join('\n\n') : `No git repository in or directly under ${start}.`);
