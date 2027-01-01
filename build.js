// Runs every adapter in ./adapters and every post source in ./posts and writes site/data.json, then the agent files and the changes feed. Adding a chain = adding one adapter file.
// Adapter contract: default export { chain, sources: [{label,url}], fetch(): Promise<{proposals, notes?, reason?}> }
import { readdir, writeFile } from 'node:fs/promises';
import { classify, SUBS } from './lib/tags.js';
import { loadDiffs, validateDiffs } from './lib/diffs.js';
import { writeAgentFiles } from './lib/agent-files.js';
import { writeChanges, getJson, ORIGIN } from './lib/changes.js';
import { retainOnchain } from './adapters/arbitrum.js';
import { collectPosts } from './lib/feed.js';
import { loadSummary } from './lib/summary.js';

export const RESEARCH_DAYS = 90;

export async function runAdapter(adapter, file) {
  const base = { chain: adapter.chain, adapter: `adapters/${file}`, sources: adapter.sources || [], fetched_at: new Date().toISOString() };
  try {
    const { proposals = [], notes = [], reason } = await adapter.fetch();
    for (const p of proposals) Object.assign(p, classify(p));
    if (!proposals.length) return { ...base, status: 'empty', reason: reason || 'Canonical source returned no proposals.', notes, count: 0, proposals: [] };
    return { ...base, status: 'ok', reason: null, notes, count: proposals.length, proposals };
  } catch (e) {
    return { ...base, status: 'error', reason: `Fetch failed: ${e.message}`, notes: [], count: 0, proposals: [] };
  }
}

// Chain diff tab: hand-curated facts, validated (every fact sourced and dated) before it is written.
async function writeDiffs() {
  const diffs = await loadDiffs();
  const errs = validateDiffs(diffs);
  if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
  await writeFile(new URL('./site/diffs.json', import.meta.url), JSON.stringify(diffs));
  console.log(`wrote site/diffs.json (${diffs.chains.length} chains, ${diffs.chains.reduce((n, c) => n + Object.keys(c.facts).length, 0)} facts)`);
}

// Research tab: one file per source in ./posts. Posts are kept for the last RESEARCH_DAYS days (UTC dates).
async function loadResearch(now = new Date()) {
  const files = (await readdir(new URL('./posts/', import.meta.url))).filter((f) => f.endsWith('.js')).sort();
  const sources = await Promise.all(files.map(async (f) => ({ id: f.replace(/\.js$/, ''), ...(await import(`./posts/${f}`)).default })));
  const since = new Date(now - RESEARCH_DAYS * 864e5).toISOString().slice(0, 10);
  const research = await collectPosts(sources, since, now);
  for (const m of research.sources) console.log(`${(`post:${m.id}`).padEnd(22)} ${m.status.padEnd(6)} ${String(m.count).padStart(5)} posts newest ${m.latest || '-'} ${m.reason || ''}${m.dropped ? ` (${m.dropped} undated/untitled dropped)` : ''}`);
  return research;
}

// Arbitrum: an on-chain vote that reached a terminal state keeps that status after it ages out of the adapter's ~40-day
// RPC scan. The previous build is the live data.json, so this survives fresh CI runs. Throws if it cannot be read,
// rather than deploy rows that fall back to their Snapshot status.
async function retainArbitrum(chains) {
  const arb = chains.find((c) => c.chain === 'Arbitrum' && c.status === 'ok');
  if (!arb) return;
  const prev = await getJson(`${ORIGIN}/data.json`);
  if (prev.error) throw new Error(`cannot read ${ORIGIN}/data.json (${prev.error}); not dropping retained Arbitrum on-chain statuses`);
  const known = prev.json?.chains?.find((c) => c.chain === 'Arbitrum')?.proposals || [];
  arb.proposals = retainOnchain(arb.proposals, known);
  for (const p of arb.proposals) Object.assign(p, classify(p));
  arb.count = arb.proposals.length;
}

// A transient Optimism forum failure must not remove every Optimism upgrade from the site.
// Keep the failure visible and preserve the previous fetch time; the next successful build replaces these rows.
export function retainOptimism(current, previous) {
  if (current.chain !== 'Optimism / OP Stack' || current.status !== 'error' || !previous?.proposals?.length) return current;
  return {
    ...current,
    fetched_at: previous.fetched_at || current.fetched_at,
    reason: `${current.reason}. Showing ${previous.proposals.length} rows retained from the previous fetch (${previous.fetched_at || 'time unknown'}).`,
    notes: previous.notes || [],
    count: previous.proposals.length,
    proposals: previous.proposals,
  };
}

async function retainFailedOptimism(chains) {
  const i = chains.findIndex((c) => c.chain === 'Optimism / OP Stack' && c.status === 'error');
  if (i < 0) return;
  const prev = await getJson(ORIGIN + '/data.json');
  if (prev.error || prev.missing) {
    console.warn('Optimism previous data not retained (' + (prev.error || 'no previous data') + ')');
    return;
  }
  chains[i] = retainOptimism(chains[i], prev.json?.chains?.find((c) => c.chain === 'Optimism / OP Stack'));
}

async function main() {
  if (process.argv.includes('--diffs-only')) return writeDiffs();
  const files = (await readdir(new URL('./adapters/', import.meta.url))).filter((f) => f.endsWith('.js')).sort();
  const chains = await Promise.all(files.map(async (f) => {
    const t = Date.now();
    const r = await runAdapter((await import(`./adapters/${f}`)).default, f);
    console.log(`${r.chain.padEnd(22)} ${r.status.padEnd(6)} ${String(r.count).padStart(5)} rows  ${Date.now() - t}ms ${r.reason || ''}`);
    return r;
  }));
  await retainArbitrum(chains);
  await retainFailedOptimism(chains);
  const taxonomy = Object.fromEntries(Object.entries(SUBS).map(([t, subs]) => [t, subs.map(([id, label]) => [id, label])]));
  const data = { generated_at: new Date().toISOString(), taxonomy, chains, research: await loadResearch(), summary: await loadSummary() };
  await writeFile(new URL('./site/data.json', import.meta.url), JSON.stringify(data));
  await writeDiffs();
  const n = await writeAgentFiles(data);
  console.log(`wrote site/data.json (${chains.reduce((n, c) => n + c.count, 0)} rows)`);
  console.log(`wrote site/llms.txt and site/api/*.json (${n} chains)`);
  if (!process.argv.includes('--no-changes')) { // offline builds: npm run build -- --no-changes
    const c = await writeChanges(data);
    console.log(`wrote site/changes.json and site/feed.xml (${c.total} entries, ${c.added} new this build)`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main();
