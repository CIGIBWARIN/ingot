// PreToolUse(Bash|PowerShell): ask before a command that loses work or prints secrets. It never denies, and it is a seat
// belt against accidents, not a security boundary. INGOT_GUARD=off disables it.
import fs from 'node:fs';

const DB_CLIENT = /(^|[\s/])(psql|mysql|mariadb|sqlite3|sqlcmd|invoke-sqlcmd|cockroach|clickhouse-client|d1 execute)($|\s)/i;
const SECRET = /((^|[\\/])(?!.*\.(example|sample|template|dist|defaults|d\.ts)$)([\w.-]*\.env|\.env\.[\w.-]+)$)|cloudflared[\\/].*\.(json|pem)$/i;
// Git and GNU tools accept a long option cut short, so --har counts as --hard.
const has = (a, short, long) => a.some((x) => (x.length > 2 && x.startsWith('--') && long?.startsWith(x)) || (short && new RegExp(`^-[a-zA-Z]*${short}`).test(x)));
// A delete target that could take far more than was meant: a root, home, drive, parent, bare wildcard or variable.
const wide = (t) => {
  const p = t.replace(/\\/g, '/').replace(/\/{2,}/g, '/').replace(/(.)\/$/, '$1');
  return /[$%]|(^|\/)\.\.(\/|$)/.test(p) || /^(\.\/)?(\*|\*\.\*|\.\*|\.)$/.test(p) ||
    /^(\/|~|\/[^/]+|[a-z]:|\/(mnt\/)?[a-z]|(\/(mnt\/)?[a-z]|[a-z]:)?\/(users|home)(\/[^/]+)?|(\/mnt)?\/[a-z]\/[^/]*\*)(\/\*)?$/i.test(p);
};

// [what matched and what is lost, safer command, test(program, args, context)]
const git = (sub, test) => (p, a) => p === 'git' && a[0] === sub && test(a.slice(1));
const docker = (test) => (p, a) => /^(docker|podman)(-compose)?$/.test(p) && test(p.endsWith('compose') ? ['compose', ...a] : a);
const RULES = [
  ['a force push overwrites commits on the remote', 'git push --force-with-lease', git('push', (a) => has(a, 'f', '--force') || a.some((x) => /^\+./.test(x)))],
  ['this deletes branches on the remote', 'check first that nothing on them is unmerged', git('push', (a) => has(a, 'd', '--delete') || has(a, '', '--mirror') || a.some((x) => /^:./.test(x)))],
  ['git reset --hard discards uncommitted changes', 'git stash -u', git('reset', (a) => has(a, '', '--hard'))],
  ['git clean -f permanently deletes untracked files', 'git clean -n to list them first', git('clean', (a) => has(a, 'f', '--force') && !has(a, 'n', '--dry-run'))],
  ['checking out "." discards uncommitted changes', 'git stash', git('checkout', (a) => a.some((x) => /^(\.\/?|:\/)$/.test(x)))],
  ['restoring "." discards uncommitted changes', 'git stash', git('restore', (a) => a.some((x) => /^(\.\/?|:\/)$/.test(x)) && (!has(a, 'S', '--staged') || has(a, 'W', '--worktree')))],
  ['force-deleting a branch can drop unmerged commits', 'git branch -d', git('branch', (a) => has(a, 'D') || (has(a, 'd', '--delete') && has(a, 'f', '--force')))],
  ['--no-verify skips the checks the hooks run', 'the same command without it', (p, a) => p === 'git' && (has(a.filter((x) => x.length > 6), '', '--no-verify') || (a[0] === 'commit' && a.some((x) => /^-[aeipqsvz]*n/.test(x))))],
  ['removing volumes deletes the data in them', 'docker volume ls, and back up first', docker((a) => a[0] === 'volume' && /^(rm|remove|prune)$/.test(a[1]))],
  ['system prune deletes stopped containers, unused networks and images', 'docker system df to see what is there', docker((a) => a[0] === 'system' && a[1] === 'prune')],
  ['compose down -v deletes the project\'s volumes and their data', 'docker compose down', docker((a) => a[0] === 'compose' && a.includes('down') && has(a, 'v', '--volumes'))],
  ['dropping or truncating deletes the data', 'take a dump first (pg_dump, mysqldump)', (p, a, c) => p === 'dropdb' || /\b(drop\s+(database|schema|table)|truncate\s+[\w\"`]+)/i.test(c.sql ?? '')],
  ['mkfs formats the disk and erases it', 'lsblk -f to check the device first', (p) => /^mkfs(\.\w+)?$/.test(p)],
  ['dd onto a device overwrites the whole disk', 'lsblk to check the device first', (p, a) => p === 'dd' && a.some((x) => /^of=\/dev\/(?!null$)/.test(x))],
  ['this recursive delete can remove far more than intended', 'list the target first and name the exact folder', (p, a, c) => {
    const ps = /^(remove-item|ri|rm|del|rd|rmdir|erase)$/.test(p);
    const recurse = (p === 'rm' && has(a, '[rR]', '--recursive')) || (ps && a.some((x) => /^(-r(e(c(u(r(s(e)?)?)?)?)?)?(:\$true)?|\/\/?s)$/i.test(x)));
    // Options, redirects and the values that follow them are not targets.
    const targets = a.filter((x, i) => !/^(-|\/\/?[sqf]$|[*&\d]?[<>])/i.test(x) && !/^([*&\d]?(>>?|<)|-(ea|erroraction|include|exclude|filter))$/i.test(a[i - 1] ?? ''));
    return recurse && (c.remote || targets.some(wide));
  }],
  ['this prints secrets into the conversation', 'print only the key names, or open .env.example', (p, a) => {
    if (p === 'cloudflared') return a[0] === 'tunnel' && a[1] === 'token';
    let files = a;
    if (/^(grep|rg|select-string|sls|sed|awk)$/.test(p)) {
      // Quiet, list and count modes print no file content, and sed -i edits in place.
      if (p === 'sed' ? has(a, 'i', '--in-place') : p !== 'awk' && has(a, '[qlc]', '--quiet')) return false;
      const plain = a.filter((x) => !x.startsWith('-'));
      files = a.some((x) => /^(-e|-pattern)$/i.test(x)) ? plain : plain.slice(1);
    } else if (!/^(cat|type|gc|get-content|head|tail|less|more|bat|nl|tac|strings|xxd|base64)$/.test(p)) return false;
    return !a.some((x) => /^1?>/.test(x)) && files.some((x) => SECRET.test(x));
  }],
];

const QUOTED = /'[^']*'|"(?:\\[\s\S]|[^"\\])*"/y;
// Splits a command into simple commands (lists of words, quotes removed), plus the commands inside $() and backticks.
function parse(text, ps) {
  const bodies = [];
  // Here-documents and here-strings are data for the command before them, never commands on their own.
  text = text.replace(/<<-?\s*(['"]?)([A-Za-z_][\w.-]*)\1([^\n]*)\n([\s\S]*?)\n\t*\2(?![\w])/g, (_, q, tag, rest, body) => ` \u0001${bodies.push(body) - 1} ${rest}`)
    .replace(/@(['"])\r?\n([\s\S]*?)\r?\n\1@/g, (_, q, body) => ` \u0001${bodies.push(body) - 1} `);
  const segments = [], subs = [];
  let words = [], word = null, quote = '';
  const endWord = () => { if (word !== null) words.push(word); word = null; };
  const endSegment = (op) => { endWord(); if (words.length) segments.push({ words, op }); words = []; };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], next = text[i + 1] ?? '';
    if (quote === "'") { if (ch === "'") quote = ''; else word += ch; continue; }
    if (ch === (ps ? '`' : '\\') && (ps || (quote ? '"\\$`\n' : '"\'\\ $`\n;&|()').includes(next))) { if (next !== '\n') word = (word ?? '') + next; i++; continue; }
    if (ch === '$' && next === "'" && !quote && !ps) {
      const s = /^\$'((?:\\[\s\S]|[^'\\])*)'/.exec(text.slice(i));
      if (!s) throw new Error('unclosed quote');
      word = (word ?? '') + s[1];
      i += s[0].length - 1;
    } else if ((ch === '$' && next === '(') || (ch === '`' && !ps)) {
      let end = i + 1, depth = 1;
      if (ch === '`') end = text.indexOf('`', i + 1);
      else for (end = i + 2; end < text.length; end++) {
        QUOTED.lastIndex = end;
        const s = QUOTED.exec(text);
        if (s) end += s[0].length - 1;
        else if (text[end] === '\\' && !ps) end++;
        else if (text[end] === '(') depth++;
        else if (text[end] === ')' && !--depth) break;
      }
      if (end < 0 || end >= text.length) throw new Error('unclosed substitution');
      subs.push(text.slice(i + (ch === '`' ? 1 : 2), end));
      word = (word ?? '') + text.slice(i, end + 1);
      i = end;
    } else if (quote) { if (ch === '"') quote = ''; else word += ch; }
    else if (ch === '"' || ch === "'") { quote = ch; word ??= ''; }
    else if (ch === '#' && word === null) { while (i + 1 < text.length && text[i + 1] !== '\n') i++; }
    else if (/[;\n|()]/.test(ch) || (ch === '&' && next !== '>' && text[i - 1] !== '>')) endSegment(ch === '|' && next !== '|' ? '|' : ';');
    else if (/\s/.test(ch)) endWord();
    else word = (word ?? '') + ch;
  }
  if (quote) throw new Error('unclosed quote');
  endSegment(';');
  return { segments, subs, bodies };
}

const WRAPPER = /^(sudo|doas|env|nohup|time|timeout|nice|command|exec|xargs|then|do|else|elif|if|while|!|\{|\}|&|\.|%|foreach-object)$|^\w+=/i;
const name = (w = '') => w.replace(/^.*[\\/]/, '').replace(/\.exe$/i, '').toLowerCase();

function inspect(text, ps, remote = false, depth = 0) {
  if (depth > 5) return null;
  const { segments, subs, bodies } = parse(text, ps);
  for (const s of subs) { const hit = inspect(s, ps, remote, depth + 1); if (hit) return hit; }
  let piped = [], client = false, fed = '';
  for (const { words, op } of segments) {
    const body = words.filter((w) => w[0] === '\u0001').map((w) => bodies[w.slice(1)]).join('\n');
    let w = words.filter((x) => x[0] !== '\u0001');
    if (ps && /^\$[\w:]+$/.test(w[0]) && w[1] === '=') w = w.slice(2);
    // Skip wrappers and their options, e.g. sudo -u app timeout 30.
    let wrapped = false;
    while (w.length && (WRAPPER.test(w[0]) || (wrapped && /^(-|\d+[smhd]?$)/.test(w[0])))) {
      const takesValue = /^(-[a-zA-Z]*[ug]|--user|--group)$/.test(w[0]);
      wrapped = true;
      w = w.slice(takesValue ? 2 : 1);
    }
    let program = name(w[0]), args = w.slice(1);
    const run = (script, isRemote = remote, shellPs = ps) => inspect(script, shellPs, isRemote, depth + 1);
    // What the command reads on stdin: its here-document, or the text piped into it. Shells run it.
    const input = body || fed;
    const withInput = (script) => (input ? `${script} <<'INGOT_STDIN'\n${input}\nINGOT_STDIN` : script);
    let inner = null;
    if (program === 'ssh') {
      let i = 0;
      const skipOptions = () => { while (args[i]?.startsWith('-')) i += /^-[BbcDEeFIiJLlmOoPpQRSWw]$/.test(args[i]) ? 2 : 1; };
      skipOptions();
      i++;
      skipOptions();
      inner = args.length > i ? run(withInput(args.slice(i).join(' ')), true, false) : run(input, true, false);
    } else if (/^(bash|sh|zsh|dash|su|pwsh|powershell|cmd)$/.test(program)) {
      const i = args.findIndex((a) => /^(-[a-z]*c|-command|\/\/?[ck])$/i.test(a));
      const isPs = /^(pwsh|powershell)$/.test(program);
      if (i >= 0) inner = run(/^(cmd|pwsh|powershell)$/.test(program) ? args.slice(i + 1).join(' ') : args[i + 1] ?? '', remote, isPs);
      else if (input) inner = run(input, remote, isPs);
    } else if (/^(eval|iex|invoke-expression)$/.test(program)) inner = run(args.join(' '));
    else if (program === 'wsl' || (/^(docker|podman)(-compose)?$/.test(program) && args.includes('exec'))) {
      // What runs inside: everything from the first shell or client name on.
      const i = args.findIndex((a) => /^(bash|sh|psql|mysql|mariadb|sqlite3|rm|git|cat|dropdb)$/.test(name(a)));
      if (i >= 0) inner = run(withInput(args.slice(i).map((a) => `'${a.replace(/'/g, `'\\''`)}'`).join(' ')), remote, false);
    }
    if (inner) return inner;
    // Drop global options, so git -C dir push and docker --context x volume rm read like the short forms.
    if (program === 'git') while (args[0]?.startsWith('-')) args = args.slice(/^(-C|-c|--git-dir|--work-tree|--namespace)$/.test(args[0]) ? 2 : 1);
    if (/^(docker|podman)$/.test(program)) while (args[0]?.startsWith('-')) args = args.slice(/^(-H|-c|-l|--host|--context|--config|--log-level|--url|--connection)$/.test(args[0]) ? 2 : 1);
    // A commit, tag or stash message is text, not an option.
    if (program === 'git') args = args.filter((a, i) => !/^(-[a-zA-Z]*m|--message)$/.test(args[i - 1] ?? ''));
    const c = { remote, body };
    const rule = RULES.find(([, , test]) => test(program, args, c));
    if (rule) return rule;
    // SQL may arrive through a pipe (echo ... | psql), so judge it once the whole pipeline has been read.
    piped.push(...words.map((x) => (x[0] === '\u0001' ? bodies[x.slice(1)] : x)));
    client ||= DB_CLIENT.test(/^(docker|podman|docker-compose|wsl|ssh|npx|pnpm|wrangler|supabase)$/.test(program) ? [program, ...args].join(' ') : program);
    fed = op !== '|' ? '' : body || (/^(echo|printf|write-output)$/.test(program) ? args.filter((a) => !/^-[neE]+$/.test(a)).join(' ') : '');
    if (op === '|') continue;
    const sql = client && RULES.find(([, , test]) => test('', [], { sql: piped.join(' ') }));
    if (sql) return sql;
    piped = [];
    client = false;
  }
  return null;
}

if (process.env.INGOT_GUARD?.toLowerCase() !== 'off') {
  try {
    const { tool_name, tool_input } = JSON.parse(fs.readFileSync(0, 'utf8'));
    const hit = inspect(String(tool_input?.command ?? ''), tool_name === 'PowerShell');
    if (hit) process.stdout.write(JSON.stringify({
      hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: `Ingot guard: ${hit[0]}; safer: ${hit[1]}.` },
    }));
  } catch (e) {
    process.stderr.write(`Ingot guard could not read this command, so it was not checked: ${e.message.replace(/\s+/g, ' ')}\n`);
  }
}
