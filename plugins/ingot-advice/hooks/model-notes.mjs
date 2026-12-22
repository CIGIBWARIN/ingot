// Hooks aren't told the model, so read it from the transcript, then settings; failing both, send every note once.
// A note goes only to the version in its heading: advice for one model can be wrong for the next.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { modelState } from './project.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const FAMILIES = [[/fable|mythos/, 'fable'], [/opus/, 'opus'], [/sonnet/, 'sonnet']];

function latestModel(transcript) {
  try {
    const fd = fs.openSync(transcript, 'r');
    const size = fs.fstatSync(fd).size;
    const len = Math.min(size, 512 * 1024);
    const buf = Buffer.alloc(len);
    fs.readSync(fd, buf, 0, len, size - len);
    fs.closeSync(fd);
    const ids = [...buf.toString('utf8').matchAll(/"model":"(claude-[^"]+)"/g)].map((m) => m[1]);
    return ids.at(-1) ?? '';
  } catch { return ''; }
}

function configuredModel() {
  if (process.env.ANTHROPIC_MODEL) return process.env.ANTHROPIC_MODEL;
  for (const f of ['.claude/settings.local.json', '.claude/settings.json', path.join(os.homedir(), '.claude', 'settings.json')]) {
    try { const m = JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, '')).model; if (m) return m; } catch {}
  }
  return '';
}

try {
  let input = {};
  try { input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch {}
  const model = (latestModel(input.transcript_path) || configuredModel()).toLowerCase();
  // A bare alias such as "opus" says nothing about the version, so it counts as unknown.
  const known = /claude-/.test(model);
  if (input.session_id) {
    const state = modelState(input.session_id);
    let last = '';
    try { last = fs.readFileSync(state, 'utf8'); } catch {}
    const note = (f) => fs.readFileSync(path.join(root, 'models', `${f}.md`), 'utf8');
    const family = FAMILIES.find(([re]) => re.test(model))?.[1];
    // claude-opus-5-5-20260901 is version 5.5: a minor version has at most two digits, a date has eight.
    const version = model.match(/(?:fable|mythos|opus|sonnet)-(\d+(?:-\d{1,2})?)(?!\d)/)?.[1].replace('-', '.');
    const fits = family && note(family).match(/^## On \w+ ([\d.]+)/m)?.[1] === version ? family : 'none';
    let context = '';
    if (!known && !last) { context = '\nApply only a section below that names the model and version you are; otherwise ignore them all.\n' + FAMILIES.map(([, f]) => note(f)).join(''); last = 'all'; }
    else if (last === 'all' && known) last = fits;
    else if (known && last !== fits) { last = fits; if (fits !== 'none') context = note(fits); }
    fs.writeFileSync(state, last);
    if (context) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: context } }));
  }
} catch {
  // Never block a prompt over missing notes.
}
