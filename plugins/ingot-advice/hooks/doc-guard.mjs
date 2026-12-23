// PostToolUse(Write): in code projects, when Claude creates a typical unrequested doc (a summary of changes, an implementation
// write-up, a progress log), remind it to check that the doc is wanted. Writing, notes and research projects are left alone.
import fs from 'node:fs';
import path from 'node:path';
import { isCodeProject, safeList } from './project.mjs';

const word = (list) => new RegExp(`(^|[-_ .])(${list})([-_ .]|$)`);
const REPORT = word('summary|summaries|changes|implementation|progress|walkthrough');
// Normal in a docs folder the project keeps, suspect elsewhere.
const DESIGN = word('overview|architecture');

let input = '';
process.stdin.on('data', (d) => (input += d));
process.stdin.on('end', () => {
  try {
    const { tool_input: ti = {}, tool_response: tr = {} } = JSON.parse(input);
    const file = String(ti.file_path || tr.filePath || '');
    const name = path.basename(file).toLowerCase();
    if (tr.type !== 'create' || !/\.(md|mdx|rst|txt)$/.test(name) || !isCodeProject()) return;
    // Judge the path inside the session folder, so a parent folder called src or docs doesn't count.
    const real = fs.realpathSync.native;
    const rel = path.relative(real('.'), path.join(real(path.dirname(file)), path.basename(file))).replace(/\\/g, '/');
    // Desktop app sessions can run in <repo>/.claude/worktrees/<name>/.
    const p = rel.toLowerCase().replace(/^\.claude\/worktrees\/[^/]+\//, '');
    // Files elsewhere, Claude's own files, scratch files, archived copies and decision records are not stray docs.
    if (/^(\.\.\/|[a-z]:|\/)|(^|\/)(\.claude|archive|adrs?|decisions)\/|scratchpad|claude\.md$|skill\.md$/.test(p)) return;
    const docsDir = rel.match(/^(.*?\/)?docs\//i)?.[0];
    const keepsDocs = docsDir && safeList(docsDir).length > 1;
    const stem = name.replace(/\.[^.]+$/, '');
    const stray = REPORT.test(stem) || (!keepsDocs && (docsDir || DESIGN.test(stem))) || (name === 'readme.md' && /(^|\/)(src|lib|app|tests?)\//.test(p));
    if (!stray) return;
    process.stdout.write(JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PostToolUse',
        additionalContext: `You just created ${path.basename(file)}, a documentation file. If the user asked for it or the project needs it, keep it. If it only reports what you did, put that in your reply and remove the file you just made.`,
      },
    }));
  } catch {
    // Malformed input: stay silent rather than interrupt the session.
  }
});
