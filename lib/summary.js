// Daily summary box on the Proposals view: hand-written data/summary.json, rewritten by the daily audit (see data/summary.README.md).
import { readFile } from 'node:fs/promises';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isDay = (s) => DAY.test(s || '') && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
const text = (v) => typeof v === 'string' && v.trim() !== '';

/** Returns a list of errors; empty means valid. `null` (no file) is valid and renders no box. */
export function validateSummary(s) {
  if (s == null) return [];
  const errors = [];
  if (typeof s !== 'object' || Array.isArray(s)) return ['summary: not an object'];
  if (!isDay(s.date)) errors.push(`summary: bad date ${JSON.stringify(s.date)} (want YYYY-MM-DD)`);
  if (!Array.isArray(s.items)) return [...errors, 'summary: items must be an array'];
  s.items.forEach((it, i) => {
    const at = `summary.items[${i}]`;
    for (const k of ['chain', 'lead', 'text']) if (!text(it?.[k])) errors.push(`${at}: empty ${k}`);
    if (!Array.isArray(it?.links) || !it.links.length) errors.push(`${at}: no source link`);
    for (const l of it?.links || []) if (!text(l?.label) || !/^https:\/\/\S+$/.test(l?.url || '')) errors.push(`${at}: link without label or https URL`);
  });
  return errors;
}

/** The summary to ship, or null when the file is missing or has no items. Throws when the file is invalid. */
export async function loadSummary(file = new URL('../data/summary.json', import.meta.url)) {
  let s;
  try { s = JSON.parse(await readFile(file, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
  const errs = validateSummary(s);
  if (errs.length) throw new Error(errs.join('\n'));
  return s.items.length ? s : null;
}
