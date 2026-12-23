---
name: help
description: List Ingot's commands and what each does, or explain one of them. Use when the user asks what Ingot can do, which command to use, or how one works.
argument-hint: "[a command, such as check, or nothing for the list]"
---

# Help

Only explain. Don't run a command, look through the project or change anything.

- **Nothing asked:** show the list below as it is, then stop.
- **A command named:** read `${CLAUDE_SKILL_DIR}/../<command>/SKILL.md` and say in 5 lines at most what it does, when to use it, what it changes or asks first, and one example to type.
- **A goal instead** ("I want to launch"): name the one command that fits, why, and what to type.
- **Not a command:** say so and show the list.

## The list

**Begin**
- `/ingot:start`: starts a new project, sets up an existing one, or says what's next. Not sure? Use this one.

**Make**
- `/ingot:build`: makes something match a target, checking the real result until it does.
- `/ingot:delegate`: gets many jobs done, across projects or down a to-do list.

**Make better**
- `/ingot:check`: is it ready for real people? Security, privacy, legal duties, accessibility, speed.
- `/ingot:cleanup`: fixes the worst problems in old code, in steps you can undo.
- `/ingot:improve`: checks whether a tip or video is true, or finds what slows a project down.

**Ingot itself**
- `/ingot:settings`: reply length, tips, project type and the guard. Add `tune` to set Claude up for this project.
- `/ingot:update`: updates everything and finds leftovers.
- `/ingot:help`: this list. Add a name, such as `/ingot:help check`, to hear more about one.

You can also just ask in your own words, and Claude picks the command that fits.
