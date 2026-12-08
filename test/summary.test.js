import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadSummary, validateSummary } from '../lib/summary.js';
import { summaryDayLabel } from '../site/derive.js';

const good = {
  date: '2026-12-08',
  items: [{ chain: 'Polygon PoS', lead: 'Salvador moved', text: 'To block 99,034,200.', links: [{ label: 'bor v2.13.0', url: 'https://github.com/0xPolygon/bor/releases/tag/v2.13.0' }] }],
};

test('the committed data/summary.json is valid and has items', async () => {
  const s = await loadSummary();
  assert.ok(s && s.items.length >= 1);
  assert.deepEqual(validateSummary(s), []);
});

test('a missing file or empty items means no box', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'summary-'));
  assert.equal(await loadSummary(pathToFileURL(join(dir, 'nope.json'))), null);
  const empty = pathToFileURL(join(dir, 'empty.json'));
  await writeFile(empty, JSON.stringify({ date: '2026-12-08', items: [] }));
  assert.equal(await loadSummary(empty), null);
});

test('bad date, empty fields and non-https links are rejected', () => {
  assert.deepEqual(validateSummary(good), []);
  assert.deepEqual(validateSummary(null), []);
  assert.match(validateSummary({ ...good, date: '8 Dec 2026' }).join(), /bad date/);
  assert.match(validateSummary({ ...good, date: '2026-02-30' }).join(), /bad date/);
  assert.match(validateSummary({ ...good, items: [{ ...good.items[0], links: [] }] }).join(), /no source link/);
  assert.match(validateSummary({ ...good, items: [{ ...good.items[0], links: [{ label: 'x', url: 'http://example.com' }] }] }).join(), /https/);
  assert.match(validateSummary({ ...good, items: [{ ...good.items[0], text: ' ' }] }).join(), /empty text/);
});

test('summary day label reads the calendar day as written', () => {
  assert.equal(summaryDayLabel('2026-12-08'), '8 Dec 2026');
});
