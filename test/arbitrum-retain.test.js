import test from 'node:test';
import assert from 'node:assert/strict';
import { retainOnchain, REMEMBERED, pickForumTopics } from '../adapters/arbitrum.js';

const SNAP = 'https://snapshot.box/#/s:arbitrumfoundation.eth/proposal/0x6bb55945d25b6a5ffe8469533b6c4953d27e0fd79e74ce1b5711eea9a3c47f4c';
const LEGACY_TALLY = 'https://www.tally.xyz/gov/arbitrum/proposal/13896834153453164714583864120890761874146246873313169704564229689026944142588';
const TALLY = 'https://gov.arbitrum.foundation/proposal/13896834153453164714583864120890761874146246873313169704564229689026944142588?govId=eip155:42161:0xf07ded9dc292157749b6fd268e37df6ea38395b9';
const glam = (o = {}) => ({
  chain: 'Arbitrum', id: 'snapshot:0x6bb55945', title: '[CONSTITUTIONAL] AIP: Update Arbitrum One and Nova L1-Pricing Parameters for Ethereum Glamsterdam',
  status: 'Snapshot closed', type: 'AIP (Snapshot vote)', url: SNAP,
  dates: [{ label: 'vote start', value: '2026-10-15' }, { label: 'vote end', value: '2026-10-22' }], ...o,
});
const executed = (o = {}) => glam({ status: 'on-chain executed (Core Governor)', type: 'AIP (on-chain, Core Governor)', url: TALLY,
  dates: [{ label: 'vote start', value: '2026-10-15' }, { label: 'vote end', value: '2026-10-22' }, { label: 'proposed on-chain', value: '2026-10-26' }], ...o });

test('Arbitrum: Glamsterdam L1-pricing AIP keeps on-chain executed after the live site already fell back to Snapshot closed', () => {
  assert.equal(REMEMBERED[0].id, 'snapshot:0x6bb55945');
  const [r] = retainOnchain([glam()], [glam()]); // previous build already shows "Snapshot closed"
  assert.equal(r.status, 'on-chain executed (Core Governor)');
  assert.equal(r.url, TALLY);
  assert.equal(r.type, 'AIP (on-chain, Core Governor)');
  assert.deepEqual(r.dates.at(-1), { label: 'proposed on-chain', value: '2026-10-26' });
});

test('Arbitrum: a retained terminal on-chain status survives later builds through the previous build', () => {
  const other = { chain: 'Arbitrum', id: 'snapshot:0xabc', title: 'AIP: something else', status: 'Snapshot closed', type: 'AIP (Snapshot vote)', url: 'https://snapshot.box/#/s:x/proposal/0xabc', dates: [] };
  const prev = executed({ id: 'snapshot:0xabc', title: 'AIP: something else' });
  const [r] = retainOnchain([other], [prev]);
  assert.equal(r.status, 'on-chain executed (Core Governor)');
  assert.equal(r.url, TALLY);
  assert.equal(r.dates.filter((d) => d.label === 'proposed on-chain').length, 1);
  // running again on the retained output changes nothing
  assert.deepEqual(retainOnchain([r], [r]), [r]);
});

test('Arbitrum: fresh on-chain data wins over the remembered status', () => {
  const now = executed({ status: 'on-chain defeated (Core Governor)' });
  const [r] = retainOnchain([now], [executed()]);
  assert.equal(r.status, 'on-chain defeated (Core Governor)');
  const active = executed({ status: 'on-chain queued (Core Governor)' });
  assert.equal(retainOnchain([active], [])[0].status, 'on-chain queued (Core Governor)');
});

test('Arbitrum: non-terminal remembered statuses are not kept, and unrelated Snapshot rows are untouched', () => {
  const queued = executed({ id: 'snapshot:0xdef', status: 'on-chain queued (Core Governor)' });
  const cur = glam({ id: 'snapshot:0xdef' });
  assert.equal(retainOnchain([cur], [queued])[0].status, 'Snapshot closed');
  const plain = glam({ id: 'snapshot:0x111' });
  assert.deepEqual(retainOnchain([plain], []), [plain]);
});

test('Arbitrum: a terminal on-chain row with no Snapshot row is added back when it vanishes from the scan', () => {
  const treasury = { chain: 'Arbitrum', id: 'onchain:9864473089', title: 'Transfer 1,800 ETH from the Treasury', status: 'on-chain executed (Treasury Governor)', type: 'AIP (on-chain, Treasury Governor)', url: 'https://www.tally.xyz/gov/arbitrum/proposal/9864473089', dates: [{ label: 'proposed on-chain', value: '2026-10-26' }] };
  const out = retainOnchain([glam()], [treasury, executed()]);
  assert.ok(out.some((r) => r.id === treasury.id && r.status === treasury.status));
  assert.equal(out.find((r) => r.id === 'snapshot:0x6bb55945').status, 'on-chain executed (Core Governor)');
  // still in the scan: not duplicated
  assert.equal(retainOnchain([treasury], [treasury]).filter((r) => r.id === treasury.id).length, 1);
});

test('Arbitrum: forum topics come from Proposals and Archived proposals, deduped by topic id', () => {
  const cur = [{ id: 1, title: 'About the Proposals category', pinned: true }, { id: 2, title: 'Current draft' }];
  const arch = [{ id: 27416, title: '[RFC]: Fund Completion of CEX-> DEX Incentive Research' }, { id: 2, title: 'Current draft' }, { id: 3, title: 'Pinned note', pinned: true }];
  assert.deepEqual(pickForumTopics([arch, cur]).map((t) => t.id), [27416, 2]); // archived first, so a same-title current topic merges over it
});

test('Arbitrum: retained previous rows with legacy Tally links move to the Arbitrum governance UI', () => {
  const prev = executed({ id: 'snapshot:legacy', url: LEGACY_TALLY });
  assert.equal(retainOnchain([prev], [prev])[0].url, TALLY);
  assert.equal(retainOnchain([glam({ id: 'snapshot:legacy' })], [prev])[0].url, TALLY);
  assert.equal(retainOnchain([], [prev]).find((x) => x.id === 'snapshot:legacy').url, TALLY);
});
