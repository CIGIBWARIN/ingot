// PreToolUse(Bash|PowerShell): ask before a command that loses work or prints secrets. It never denies, and it is a seat
// belt against accidents, not a security boundary. INGOT_GUARD=off disables it.
import fs from 'node:fs';
import { posix as path } from 'node:path';

const DB_CLIENT = /(^|[\s/])(psql|mysql|mariadb|sqlite3|sqlcmd|invoke-sqlcmd|cockroach|clickhouse-client|d1 execute)($|\s)/i;
const SECRET = /((^|[\\/])(?!.*\.(example|sample|template|dist|defaults|d\.ts)$)([\w.-]*\.env|\.env\.[\w.-]+)$)|cloudflared[\\/].*\.(json|pem)$/i;
// Git and GNU tools accept a long option cut short, so --har counts as --hard.
const has = (a, short, long) => a.some((x) => (x.length > 2 && x.startsWith('--') && long?.startsWith(x)) || (short && new RegExp(`^-[a-zA-Z]*${short}`).test(x)));
// Folders a build or install puts back.
const REBUILT = /^(node_modules|dist|build|out|target|bin|obj|coverage|__pycache__|\.next|\.cache|\.turbo|\.venv|venv|\.pytest_cache)$/i;
// Any other variable could hold anything, or be empty.
const KNOWN = [
  [/^(\$pwd|\$\{pwd\}|\$\(pwd\)|`pwd`|%cd%|\$psscriptroot|\$\(git rev-parse --show-toplevel\))(?=\/|$)/i, '.'],
  [/^(\$(TE?MP|TMPDIR|RUNNER_TEMP)|\$\{(TE?MP|TMPDIR|RUNNER_TEMP)\}|\$[eE][nN][vV]:[tT][eE]?[mM][pP]|%[tT][eE]?[mM][pP]%)(?=\/|$)/, '/tmp'],
  [/^(\$home|\$\{home\}|\$env:(home|userprofile)|%userprofile%)(?=\/|$)/i, '~'],
];
const WIDE = [
  /^(\/|\/[^/]+)$/,
  // A home folder and what sits directly in it.
  /^(~[^/]*|\/root|([a-z]:|\/(mnt\/)?[a-z])?\/(users|home)\/[^/]+)(\/onedrive[^/]*)?(\/(?!(\.cache|\.npm|node_modules)$)[^/]+)?$/i,
  // One project or one folder of documents inside it.
  /^(~[^/]*|\/root|([a-z]:|\/(mnt\/)?[a-z])?\/(users|home)\/[^/]+)\/((onedrive[^/]*|documents|desktop|pictures|music|videos|movies|projects?|code|source|src|repos?|dev|work|workspaces?|git|github|sites)\/)+(?!(node_modules|dist|build|out|target)$)[^/]+$/i,
  // A drive and what sits directly on it.
  /^([a-z]:|\/(mnt\/)?[a-z])(\/[^/]+)?$/i,
  /^([a-z]:|\/(mnt\/)?[a-z])\/(windows(?!\/temp\/)|program files[^/]*|programdata)\//i,
  /^\/(etc|boot|var\/lib(?!\/apt\/lists))(\/|$)|^\/usr(?!\/local\/go$)(\/[^/]+){1,2}$|^\/(opt|srv|var|mnt|media|volumes)\/(?!tmp$)[^/]+$|^\/(media|volumes)\/[^/]+\/[^/]+$/i,
];
// A delete target that could take far more than was meant. vars: what this command set its variables to.
const wide = (t, vars = new Map()) => {
  let p = t.replace(/\\/g, '/');
  p = p.replace(/^\$(\w+|\{\w+\})(?=\/|$)/, (v, _, at) => {
    const value = vars.get(v.replace(/\W/g, '').toLowerCase());
    // Not $T/*, which is /* when mktemp fails.
    if (/^(\$\(|`)\s*mktemp\b/.test(value)) return /^\/+\*/.test(p.slice(at + v.length)) ? '$' : '/tmp/t';
    return value?.replace(/\\/g, '/') ?? v;
  });
  for (const [known, folder] of KNOWN) p = p.replace(known, folder);
  if (/[$%`]/.test(p)) return true;
  // A network share and what sits directly in it.
  if (/^\/\/[^/]+(\/[^/]+){1,2}\/*(\*|\*\.\*)?$/.test(p)) return true;
  p = path.normalize(p.replace(/\/{2,}/g, '/')).replace(/(.)\/$/, '$1').replace(/\/(\*|\*\.\*)$/, '') || '/';
  if (/^(\*|\*\.\*|\.\*|\.|(\.\.\/)*\.\.)$/.test(p)) return true;
  if (p.startsWith('../')) return !p.split('/').some((x) => REBUILT.test(x));
  if (/(^|\/)\.git(\/(objects|refs))?$/.test(p)) return !/^(\/private)?\/(tmp|var\/(tmp|folders))\//.test(p);
  return WIDE.some((r) => r.test(p));
};
// Options, redirects and the values that follow them are not targets.
const targetsOf = (a) => a.filter((x, i) => x !== '}' && !/^(-|\/\/?[sqf]$|[*&\d]?[<>])/i.test(x) && !/^([*&\d]?(>>?|<)|-(ea|erroraction|include|exclude|filter|depth))$/i.test(a[i - 1] ?? ''));
// Whether a pipeline hands a delete everything in a wide folder.
const wideSource = ({ source: [cmd = '', ...a], piped, vars, xargs }) => {
  const program = name(cmd);
  const find = program === 'find';
  const negated = (i) => [piped[i - 1], piped[i - 2]].some((y) => /^(-not|!)$/i.test(y));
  // A size, a date or a yes/no property still matches nearly everything, so only a comparison of names counts.
  const narrows = (x, i) => (/^(e?grep|rg|select-string|sls|findstr)$/i.test(name(x)) && !/^(-\w*v|--invert)|^-notmatch$/i.test(piped[i + 1] ?? ''))
    || /^(tail|head|-empty)$/i.test(x)
    || (/\.(starts|ends)with\b/i.test(x) && !/^(-not|!)$/i.test(piped[i - 1]) && !/^!/.test(x))
    || ((find ? /^-(i?name|i?path|i?wholename|i?regex|mtime|mmin)$/.test(x)
      : /^-(filter|include|skip|first|last)$/i.test(x) || (/^-[ci]?(match|like|eq|in)$/i.test(x) && /(^|\.)(name|fullname|basename|extension)$/i.test(piped[i - 1] ?? '')))
      && !/^[.*+^$]*$/.test(piped[i + 1] ?? '') && !negated(i) && !(find ? false : negated(i - 1)));
  if (piped.some(narrows)) return false;
  if (cmd.startsWith('$')) return true;
  const lists = /^(get-childitem|gci|ls|dir|get-item|gi|find)$/.test(program);
  if (cmd.includes(',')) return [cmd, ...a].join('').split(',').some((x) => wide(x, vars));
  if (!lists && !/^(echo|printf|write-output)$/.test(program)) return !xargs;
  const end = find ? a.findIndex((x) => x.startsWith('-')) : -1;
  const from = targetsOf(end < 0 ? a : a.slice(0, end));
  return from.length ? from.some((x) => wide(x, vars)) : lists;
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
    if (!recurse) return false;
    const fromPipe = c.piped.length > 0 && (c.xargs || ps);
    const targets = targetsOf(a).filter((x) => !(fromPipe && /^(\{\}|\$(_|psitem)(\.\w+)?)$/i.test(x)));
    return c.remote || targets.some((x) => wide(x, c.vars)) || (!targets.length && fromPipe && wideSource(c));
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
  let words = [], word = null, quote = '', subshell = 0;
  const endWord = () => { if (word !== null) words.push(word); word = null; };
  const endSegment = (op) => { endWord(); if (words.length) segments.push({ words, op, subshell }); words = []; };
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
    // In PowerShell, brackets inside or in front of a pipeline belong to it: (gci x).FullName | ri
    else if (ps && /[()]/.test(ch) && ((words.length || word !== null ? segments.at(-1)?.op : '') === '|' || (ch === ')' && /^(\.\w+)*[ \t]*\|(?!\|)/.test(text.slice(i + 1))))) endSegment('|');
    else if (/[;\n|()]/.test(ch) || (ch === '&' && next !== '>' && text[i - 1] !== '>')) {
      endSegment(ch === '|' && next !== '|' ? '|' : ';');
      subshell = Math.max(0, subshell + (ch === '(') - (ch === ')'));
    }
    else if (/\s/.test(ch)) endWord();
    else word = (word ?? '') + ch;
  }
  if (quote) throw new Error('unclosed quote');
  endSegment(';');
  return { segments, subs, bodies };
}

const WRAPPER = /^(sudo|doas|env|nohup|time|timeout|nice|command|exec|xargs|then|do|else|elif|if|while|!|\{|\}|\{\}|&|\.|%|foreach-object)$|^\w+=/i;
const name = (w = '') => w.replace(/^.*[\\/]/, '').replace(/\.exe$/i, '').toLowerCase();

const BLOCK = /^(if|then|else|elif|for|foreach|while|until|do|case|switch|function|try|trap|select)$|^\{|\{$/i;
// Whether nothing else in the command can change the variable.
const setOnce = (text, v, ps) => (ps
  ? text.match(new RegExp(`\\$(\\w+:)?${v}\\s*([-+*/%]|\\?\\?)?=`, 'gi'))?.length === 1
    && !new RegExp(`\\(\\s*\\$${v}\\s+in\\b|\\b(set-variable|sv|clear-variable)\\b|-(outvariable|ov)\\b|(^|[;\\n&{])\\s*\\.\\s`, 'i').test(text)
  : text.match(new RegExp(`(?<![\\w-])${v}\\+?=`, 'gi'))?.length === 1
    && !new RegExp(`\\b(read|readarray|mapfile|getopts|unset|printf\\s+-v|for|select)\\b[^;\\n]*\\b${v}\\b|(^|[;\\n&|])\\s*(source|eval|\\.)\\s`, 'i').test(text)
    // Set in a pipe or in the background, or only if the command before it worked.
    && !new RegExp(`\\b${v}=[^;\\n&|]*(\\|(?!\\|)|&(?!&))|(&&|\\|\\|)\\s*${v}=[^;\\n&|]*(;|\\n)`, 'i').test(text));

function inspect(text, ps, remote = false, depth = 0) {
  if (depth > 5) return null;
  const { segments, subs, bodies } = parse(text, ps);
  for (const s of subs) { const hit = inspect(s, ps, remote, depth + 1); if (hit) return hit; }
  let piped = [], source = [], client = false, fed = '';
  let block = false;
  const vars = new Map();
  for (const { words, op, subshell } of segments) {
    const body = words.filter((w) => w[0] === '\u0001').map((w) => bodies[w.slice(1)]).join('\n');
    let w = words.filter((x) => x[0] !== '\u0001');
    // Inside a block or a subshell the value may not be the one in force later.
    block ||= BLOCK.test(w[0]);
    const known = !block && !subshell;
    if (ps && /^\$[\w:]+$/.test(w[0]) && w[1] === '=') {
      const v = w[0].slice(1);
      if (known && w.length === 3 && !/[,@[\]]|::|^\w+-\w+$/.test(w[2]) && setOnce(text, v, ps)) vars.set(v.toLowerCase(), w[2]);
      w = w.slice(2);
    } else if (!ps && known) {
      const set = w.slice(/^(export|local|declare|readonly|typeset)$/.test(w[0]) ? 1 : 0).map((x) => /^(\w+)=([\s\S]*)/.exec(x));
      // X=1 cmd sets X for cmd only, and an unquoted value with spaces is several paths.
      if (set.every(Boolean)) for (const [, v, value] of set) if ((/^(\$\(|`)/.test(value) || !/\s/.test(value)) && setOnce(text, v, ps)) vars.set(v.toLowerCase(), value);
    }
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
    const c = { remote, body, piped, source, vars, xargs: words.some((x) => name(x) === 'xargs') };
    const rule = RULES.find(([, , test]) => test(program, args, c));
    if (rule) return rule;
    if (!piped.length) source = w;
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
