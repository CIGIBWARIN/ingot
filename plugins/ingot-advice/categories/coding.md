
## Coding
- Test what could realistically break: logic, parsing, money, sign-in, data loss. A bug fix gets one test that reproduces it. Never weaken a test to make it pass.
- Before copying a pattern from the code, check it's one worth spreading. Don't copy a workaround.
- Code lives with what uses it: a page's or component's own styles, scripts and tests stay with it, not in the shared file. When a second place needs the same thing, move it to the shared file instead of copying it.
- Group files by feature, and split one that has taken on several jobs.
- A to-do list changes in the same commit as the work. No progress or summary files.
- Look at the real result: run it, and open anything visual in a browser.
- Before calling a risky or multi-file change done, run `/code-review` and fix what's really wrong.
