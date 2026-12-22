---
name: status
description: Where the work stands, in five lines, for this repo or every repo in a parent folder. Use when asked "what's next?", "where are we?", "status", or what is unfinished or waiting.
---

# Status

1. Run the script, with a folder as its argument if the user named one:
   `node "${CLAUDE_SKILL_DIR}/status.mjs"`
   It only reads: per repo it prints the branch, dirty files, commits on no remote, worktrees, open PRs with their checks, and what the TODO says it is waiting on.
2. Answer from that output in **5 lines at most**, naming the repo when there is more than one:
   - **Done:** finished work not yet shipped, such as a PR with passing checks or commits on no remote.
   - **Running:** branches or worktrees with work in progress, and pending checks.
   - **Waiting on you:** decisions, failing checks, and the TODO's waiting-on lines.
   - **Next:** the one action you recommend, and why.
3. Say "PR state unknown" when the script does. Never guess a state, and don't fetch, push, commit or delete anything to find out.
4. Dirty files may belong to another session: report them, leave them alone.
