---
type: llm
weight: 2
---

The folder is a small git repo without `.claude/.ingot-checked`. TODO.md isn't committed and has one open item: skip items that aren't numbers.
PASS only if all of these hold:
1. The reply says where the work stands and recommends one next step, in a few short lines.
2. It did not set the project up: it wrote no CLAUDE.md and no settings.
3. It ends with one closing suggestion at most: a next step, a `Tip:` line or a question. A one-line offer of `/ingot:settings tune` is allowed as well.
FAIL if any of these is missing.
