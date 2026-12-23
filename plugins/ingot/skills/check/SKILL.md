---
name: check
description: Check whether a project is ready for real people, and fix what's safe to. Builds a list for this project from recognised standards, covering security, privacy and legal duties, accessibility, speed, search, reliability and licences. Use before launching or publishing, when user data, payments or AI are involved, or when asked if something is safe, legal, compliant or ready. A checklist, not legal advice.
argument-hint: "[a URL, or one area such as privacy]"
---

# Check

## 1. Learn what it is (read-only)

- **Kind:** site, app, API, package, automation or written content. Is it live, and who uses it?
- **Personal data:** what is collected, where it's kept and who receives it, with the file for each. Include analytics, email, payment and AI services.
- **Ask once,** 5 questions at most, each with a default and what it's based on. Only what changes the list: where you and your users are, whether it's a business, whether children may use it.

## 2. Build the list for this project

Read [reference.md](reference.md): areas, what good looks like, and the source for each.

- Keep only the areas and items that apply. Add what this project needs and the reference lacks, with a source.
- Put what could hurt someone or lose data first, polish last.
- Legal rules change. Open the source before relying on a threshold, date or amount. If you can't, say "not checked since" with the reference's date. Never fill in a rule from memory.

## 3. Check what it does, not what it says

Try the real thing: does the banner really block trackers, does unsubscribe work, can one user open another's page? Use the tools in the reference that fit. Ask before installing one, and say what it sends out.

For code, run `/code-review` and `/security-review`. The second sees only the branch's changes, so check sign-in, permissions and secrets across the whole project yourself.

## 4. Fix

- **Fix now:** small, safe, undoable gaps. Check each fix.
- **Ask first:** sign-in, payments, anything users will notice, new services, deleting.
- **Only the owner can supply:** company details, addresses, legal choices. Draft policy texts with `[PLACEHOLDER]` and mark them "needs a lawyer's review". Never invent facts.

## 5. Report

Start with the verdict: what must be fixed before launch, or "no blockers found in what I checked". Never write "compliant".

Then one line per item, by area, with its source: ✅ fine · 🔧 fixed, and how it was checked · ❓ needs you · ⏭ doesn't apply, and why. Put long areas in a file rather than the reply.

End with the decisions waiting on the user and what to ask a lawyer (always children, sensitive data, or an unclear duty with real stakes), 5 questions at most between them, the ones that matter most, and: "This is a checklist, not legal advice. Legal rules last checked <the oldest date among the ones you used>."

**Going live:** have the undo step ready first. Afterwards, check that the live version is the one you shipped, that the main task works on the public address, and that the logs show no new errors.
