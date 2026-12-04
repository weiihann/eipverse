import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadDiffs, validateDiffs, DIMENSIONS, COLUMNS } from '../lib/diffs.js';

const diffs = await loadDiffs();

test('chain diff data passes schema validation', () => {
  assert.deepEqual(validateDiffs(diffs), []);
});

test('every non-blank cell has an https source URL and an ISO as-of date', () => {
  for (const c of diffs.chains) for (const [dim, f] of Object.entries(c.facts)) {
    assert.ok(f.sources.length > 0, `${c.id}.${dim} has no source`);
    for (const s of f.sources) assert.match(s.url, /^https:\/\/\S+$/, `${c.id}.${dim}`);
    assert.match(f.as_of, /^\d{4}-\d{2}-\d{2}$/, `${c.id}.${dim}`);
    assert.ok(!Number.isNaN(Date.parse(f.as_of)), `${c.id}.${dim} as_of parses`);
  }
});

test('Ethereum holds the baseline for every dimension; others only use delta marks', () => {
  const eth = diffs.chains.find((c) => c.id === 'ethereum');
  for (const [dim] of DIMENSIONS) assert.equal(eth.facts[dim]?.mark, 'base', `ethereum.${dim}`);
  for (const c of diffs.chains.filter((x) => x.id !== 'ethereum')) for (const [dim, f] of Object.entries(c.facts)) assert.ok(['+', '-', '~', '='].includes(f.mark), `${c.id}.${dim}`);
});

test('every column is present once, in order, and a missing dimension stays blank', () => {
  assert.deepEqual(diffs.chains.map((c) => c.id), COLUMNS);
  const blanks = diffs.chains.reduce((n, c) => n + DIMENSIONS.filter(([d]) => !(d in c.facts)).length, 0);
  assert.ok(blanks > 0, 'some cells are expected to be unsourced blanks');
});

test('observed facts name the RPC block they were read at', () => {
  for (const c of diffs.chains) for (const [dim, f] of Object.entries(c.facts)) if (f.kind === 'observed') assert.ok(f.sources.some((s) => /block/i.test(s.label)), `${c.id}.${dim}`);
});

test('validator rejects an unsourced or undated fact', () => {
  const bad = structuredClone(diffs);
  const c = bad.chains.find((x) => x.id === 'base');
  const dim = Object.keys(c.facts)[0];
  c.facts[dim].sources = [];
  delete c.facts[dim].as_of;
  const errs = validateDiffs(bad);
  assert.ok(errs.some((e) => e.includes('no source')));
  assert.ok(errs.some((e) => e.includes('missing as_of')));
});

test('new dimensions: mempool & ordering and RPC block tags are grouped and sourced', () => {
  const groups = new Set(diffs.groups.map(([g]) => g));
  for (const [, g] of diffs.dimensions) assert.ok(groups.has(g), `group ${g} is listed`);
  for (const id of ['ordering.mempool', 'rpc.block_tags']) assert.ok(DIMENSIONS.some(([d]) => d === id), `${id} defined`);
  const filled = (id) => diffs.chains.filter((c) => id in c.facts).map((c) => c.id);
  assert.equal(filled('rpc.block_tags').length, diffs.chains.length, 'every column has a block-tag fact');
  assert.ok(!filled('ordering.mempool').includes('gnosis'), 'Gnosis ordering stays unverified: no canonical source found');
});

test('every dimension has a drill-down blurb: what it measures and why chains differ', () => {
  for (const [id] of DIMENSIONS) {
    const info = diffs.info?.[id];
    assert.ok(Array.isArray(info) && info.length === 2, `${id} has info`);
    for (const t of info) assert.ok(typeof t === 'string' && t.trim().length > 0, `${id} blurb is written`);
  }
  for (const id of Object.keys(diffs.info)) assert.ok(DIMENSIONS.some(([d]) => d === id), `info for unknown dimension ${id}`);
});
