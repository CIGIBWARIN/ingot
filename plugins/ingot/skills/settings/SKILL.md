---
name: settings
description: Show or change how Ingot behaves (reply length, tips, project type, the guard on risky commands), or set Claude up for this project with "tune". Use when the user wants shorter or longer replies, fewer tips, a different project type, or Claude tuned, set up or optimized for this project.
argument-hint: "[replies short|detailed|off] [tips on|rare|off] [type coding|content|agentic|research|auto] [guard on|off] [tune]"
---

# Settings

| Setting | Choices (default first) | Saved for | Stored as |
|---|---|---|---|
| `replies` | `short`: the answer first, a few clear steps · `detailed`: the same shape with the reasoning · `off`: Claude's own style | you | `INGOT_REPLIES` |
| `tips` | `on`: one when it clearly helps · `rare`: only when it really matters · `off` | you | `INGOT_TIPS` |
| `type` | `auto` · `coding` · `content` · `agentic` · `research`, or several with commas | this project | `INGOT_CATEGORY` |
| `guard` | `on`: ask before a command that could lose work or show secrets · `off` | you | `INGOT_GUARD` |

"You" is `~/.claude/settings.json`; "this project" is `.claude/settings.json`. Each goes under `env`.

- **Nothing asked:** show each setting with its current value and what that means in a few words, then ask what to change.
- **A change:** plain words count ("stop the tips" is `tips off`). Write only that value and keep everything else in the file. For a default, remove the line instead.
- **Not a choice above:** change nothing and name the choices.
- **`guard off`:** only when the user asked for it. Say what it stops protecting.
- **`tune`:** follow [tune.md](tune.md).
- **When chats get summarized** is Claude Code's own setting: the user types `/autocompact 200k`. Smaller uses less of the plan's limit; larger remembers more.

Finish with what changed, and that it starts with the next session.
