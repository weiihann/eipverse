import test from 'node:test';
import assert from 'node:assert/strict';
import { runAdapter, retainOptimism } from '../build.js';

const previous = {
  chain: 'Optimism / OP Stack', status: 'ok', fetched_at: '2026-12-31T01:40:00.000Z',
  notes: ['Previous notes'], count: 1,
  proposals: [{ chain: 'Optimism / OP Stack', id: 'OP:Lagoon', title: 'Lagoon network upgrade (OP Mainnet)', status: 'scheduled' }],
};

test('Optimism: a failed fetch keeps previous rows and their time while reporting the error', async () => {
  const failed = await runAdapter({ chain: 'Optimism / OP Stack', fetch: async () => { throw new Error('429 Too Many Requests'); } }, 'optimism.js');
  const kept = retainOptimism(failed, previous);
  assert.equal(kept.status, 'error');
  assert.match(kept.reason, /429 Too Many Requests/);
  assert.match(kept.reason, /retained/);
  assert.equal(kept.count, 1);
  assert.deepEqual(kept.proposals, previous.proposals);
  assert.equal(kept.fetched_at, previous.fetched_at);
  const again = retainOptimism(failed, kept);
  assert.equal(again.reason, kept.reason);
  assert.deepEqual(again.proposals, previous.proposals);
});

test('Optimism: fresh data wins and an unavailable previous snapshot leaves the error unchanged', async () => {
  const fresh = await runAdapter({ chain: 'Optimism / OP Stack', fetch: async () => ({ proposals: [{ chain: 'Optimism / OP Stack', id: 'OP:Karst', title: 'Karst network upgrade' }] }) }, 'optimism.js');
  assert.equal(retainOptimism(fresh, previous), fresh);
  const failed = { chain: 'Optimism / OP Stack', status: 'error', proposals: [], count: 0 };
  assert.equal(retainOptimism(failed, undefined), failed);
  assert.equal(retainOptimism(failed, { proposals: [] }), failed);
  const other = { ...failed, chain: 'Ethereum' };
  assert.equal(retainOptimism(other, previous), other);
});
