// Pure data derivations shared by the page (app.js) and tests.

const MONTH = /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? (\d{1,2}),? (\d{4})/;

/** Milliseconds for a stated date string (ISO-ish or "Month D, YYYY"), else null. */
export function statedTime(v) {
  const iso = /(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}(?::\d{2})?))?/.exec(v || '');
  if (iso) return Date.parse(`${iso[1]}T${iso[2] || '00:00'}Z`);
  const m = MONTH.exec(v || '');
  return m ? Date.parse(`${m[1]} ${m[2]}, ${m[3]} UTC`) : null;
}

const newest = (r) => Math.max(...r.dates.map((d) => statedTime(d.value) ?? -Infinity));

/** Newest stated date first; rows without any parseable date last (stable otherwise). */
export function sortNewestFirst(rows) {
  return rows.map((r, i) => ({ r, i, t: newest(r) })).sort((a, b) => (b.t - a.t) || (a.i - b.i)).map((x) => x.r);
}

const isUpgrade = (r) => /^network upgrade/.test(r.type || '');
const activation = (r) => r.dates.find((d) => /activation/i.test(d.label));
const DONE = /final|withdrawn|stagnant|living|skipped|sepolia[- ]only|activated/i;

/** Does a proposal's stated target name this upgrade? ("Glamsterdam (Scheduled for Inclusion)", "Osaka/Mendel", "protocol version T14 ...") */
export function targetsUpgrade(p, name) {
  return !!name && (p.target_upgrade || '').split('; ')
    .some((t) => t === name || name.startsWith(`${t} `) || t.startsWith(`${name} (`) || t.split('/').includes(name));
}

/** Proposals (non-upgrade rows) whose stated target names this upgrade. */
function targeting(u, rows) {
  return rows.filter((p) => !isUpgrade(p) && targetsUpgrade(p, u.target_upgrade));
}

export { isUpgrade };

/** Per chain: next dated upgrade after `now`, latest dated upgrade at/before `now`,
 *  and in-progress upgrades with no stated date (non-null, non-terminal status). */
export function upgradesByChain(chains, now = Date.now()) {
  return chains.map((c) => {
    const ups = c.proposals.filter(isUpgrade).map((r) => ({ r, d: activation(r), t: statedTime(activation(r)?.value) }));
    const dated = ups.filter((u) => u.t != null).sort((a, b) => a.t - b.t);
    const pack = (u) => u && { row: u.r, date: u.d.value, proposals: targeting(u.r, c.proposals) };
    return {
      chain: c.chain,
      next: pack(dated.find((u) => u.t > now)),
      latest: pack(dated.filter((u) => u.t <= now).at(-1)),
      undated: ups.filter((u) => u.t == null && u.r.status && !DONE.test(u.r.status))
        .map((u) => ({ row: u.r, date: null, proposals: targeting(u.r, c.proposals) })),
    };
  });
}

// Scope buckets. "active" = still moving or upcoming; "historical" = shipped, closed or abandoned.
// The verbatim status is always what the page shows; the bucket only drives the default filter.
const HISTORICAL = /^(final|stagnant|stale|withdrawn|superseded|abandoned|rejected|expired|living|continuous|enabled|mainnet|cancell?ed|snapshot closed|on-chain (canceled|defeated|expired|executed|passed|rejected|failed))\b|activated|executed|skipped|sepolia[- ]only|deprecated|final \(per title\)|later upgrades activated/i;
const ACTIVE = /^(draft|review|last call|candidate|approved|backlog|idea|proposed|snapshot (active|pending)|on-chain (pending|active|succeeded|queued|voting period|deposit period))\b|scheduled|no (op )?mainnet time (set|in genesis)|draft \(per title\)/i;
const RECENT_MS = 120 * 864e5;

/** -> 'active' | 'historical'. Unknown statuses stay visible ('active') rather than being hidden. */
export function statusBucket(r, now = Date.now()) {
  const s = r.status || '';
  if (/^forum post$/i.test(s)) return now - newest(r) <= RECENT_MS ? 'active' : 'historical';
  if (HISTORICAL.test(s)) return 'historical';
  if (ACTIVE.test(s)) return 'active';
  return 'active';
}

// One short human label per canonical source URL, for rows and the sources list (the full link stays clickable).
const SOURCE_LABELS = [
  [/github\.com\/ethereum\/EIPs\/(tree|blob)\/[^/]+\/EIPS\/?$/, 'EIPs repo'],
  [/github\.com\/ethereum\/EIPs/, 'EIPs repo'],
  [/github\.com\/ethereum\/ERCs/, 'ERCs repo'],
  [/github\.com\/bnb-chain\/BEPs\/blob\/[^/]+\/README\.md/, 'BEPs README'],
  [/github\.com\/bnb-chain\/BEPs\/blob\/[^/]+\/BAPs\//, 'BAPs repo'],
  [/github\.com\/bnb-chain\/BEPs/, 'BEPs repo'],
  [/github\.com\/bnb-chain\/bsc\//, 'BSC chain config'],
  [/github\.com\/bnb-chain\/opbnb\//, 'opBNB chain config'],
  [/github\.com\/tempoxyz\/tempo\/(tree|blob)\/[^/]+\/tips/, 'TIPs repo'],
  [/github\.com\/tempoxyz\/tempo\/blob\/[^/]+\/crates\/chainspec\/src\/spec\.rs/, 'chain spec'],
  [/github\.com\/tempoxyz\/tempo\//, 'chain config'],
  [/github\.com\/monad-crypto\/MIPs\/(tree|blob)\/[^/]+\/MRCs/, 'MRCs repo'],
  [/github\.com\/monad-crypto\/MIPs/, 'MIPs repo'],
  [/github\.com\/category-labs\/monad-bft/, 'chain config'],
  [/github\.com\/ArbitrumFoundation\/docs|docs\.arbitrum\.foundation/, 'Arbitrum upgrades table'],
  [/docs\.arbitrum\.io/, 'Arbitrum docs'],
  [/snapshot\.(box|org)\/#\/s:[^/]+\/proposal\//, 'Snapshot vote'],
  [/snapshot\.(box|org)/, 'Snapshot space'],
  [/github\.com\/ethereum-optimism\/specs/, 'OP specs'],
  [/github\.com\/ethereum-optimism\/superchain-registry/, 'superchain-registry'],
  [/gov\.optimism\.io\/search/, 'OP forum search'],
  [/gov\.optimism\.io/, 'OP forum'],
  [/github\.com\/base\/base/, 'chain config'],
  [/github\.com\/0xPolygon\/Polygon-Improvement-Proposals\/(tree|blob)\/[^/]+\/PIPs\/PRC/, 'PRCs repo'],
  [/github\.com\/0xPolygon\/Polygon-Improvement-Proposals/, 'PIPs repo'],
  [/github\.com\/0xPolygon\/bor\//, 'bor chain config'],
  [/github\.com\/avalanche-foundation\/ACPs/, 'ACPs repo'],
  [/github\.com\/ava-labs\/avalanchego\//, 'avalanchego config'],
  [/forum\.arbitrum\.foundation/, 'Arbitrum forum'],
  [/tally\.xyz\/gov\/[^/]+\/proposal\//, 'On-chain vote (Tally)'],
  [/docs\.arbitrum\.foundation\/deployment-addresses/, 'Arbitrum governors'],
  [/github\.com\/gnosischain\/specs/, 'Gnosis specs'],
  [/hyperliquid\.gitbook\.io\/hyperliquid-docs\/hyperliquid-improvement-proposals-hips/, 'HIPs docs'],
  [/github\.com\/sei-protocol\/sips/, 'SIPs repo'],
  [/rest\.sei-apis\.com\/cosmos\/gov\/v1beta1\/proposals\/\d+/, 'On-chain proposal (Sei)'],
  [/rest\.sei-apis\.com\/cosmos\/gov/, 'Sei governance'],
  [/rest\.sei-apis\.com\/cosmos\/upgrade/, 'Sei upgrade module'],
  [/github\.com\/solana-foundation\/solana-improvement-documents/, 'SIMDs repo'],
  [/github\.com\/anza-xyz\/agave\/wiki\/Feature-Gate-Tracker-Schedule/i, 'Feature gate tracker'],
  [/raw\.githubusercontent\.com\/wiki\/anza-xyz\/agave\/feature-gate-tracker-schedule\.json/, 'Feature gate tracker'],
];
export function sourceLabel(url = '') {
  for (const [re, label] of SOURCE_LABELS) if (re.test(url)) return label;
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'source'; }
}

/** Chain-level sources with short labels; when two share a label, the file name tells them apart. */
export function sourceList(sources = []) {
  const labels = sources.map((s) => sourceLabel(s.url));
  return sources.map((s, i) => {
    if (labels.indexOf(labels[i]) === i) return { ...s, short: labels[i] };
    const file = s.url.split(/[/#]/).filter(Boolean).pop();
    const doc = /^([a-z]+)-(\d+)\.md$/i.exec(file);
    return { ...s, short: doc ? `${doc[1].toUpperCase()}-${doc[2]}` : `${labels[i]} · ${file}` };
  });
}

/** Chains from `order` that have at least one row, keeping that order. */
export function presentChains(order, rows) {
  const have = new Set(rows.map((r) => r.chain));
  return order.filter((c) => have.has(c));
}

/** "3h ago" for a past time; "just now" under a minute (or a clock slightly ahead). */
function agoLabel(t, now = Date.now()) {
  const m = Math.floor((now - t) / 60e3);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

/** Proposals banner text, in the visitor's local timezone: "last updated 8 Dec 2026, 13:37 (2h ago)". Empty if `built` is not a time. */
export function lastUpdatedLabel(built, now = Date.now()) {
  if (!Number.isFinite(built)) return '';
  const when = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(built);
  return `last updated ${when} (${agoLabel(built, now)})`;
}

const MON_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-12-08" -> "8 Dec 2026" (a calendar day, no timezone shift). */
export function summaryDayLabel(day) {
  const [y, m, d] = String(day).split('-').map(Number);
  return `${d} ${MON_SHORT[m - 1]} ${y}`;
}

/** Group summary items by chain, chains in `order` first; unknown chain names keep their first-seen order after those. */
export function groupSummaryByChain(items, order) {
  const groups = new Map();
  for (const it of items) {
    if (!groups.has(it.chain)) groups.set(it.chain, []);
    groups.get(it.chain).push(it);
  }
  const rank = (c) => (order.includes(c) ? order.indexOf(c) : order.length);
  return [...groups].map(([chain, list]) => ({ chain, items: list })).sort((a, b) => rank(a.chain) - rank(b.chain));
}

/** Header text for when the data was built, in the visitor's timezone. Drops the date when it is the summary day:
 *  "data built 16:32 (2h ago)"; otherwise "data built 9 Dec 2026, 16:32 (1d ago)". Empty if `built` is not a time. */
export function builtLabel(built, summaryDay, now = Date.now()) {
  if (!Number.isFinite(built)) return '';
  const d = new Date(built);
  const localDay = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const full = lastUpdatedLabel(built, now).replace(/^last updated /, '');
  const when = localDay === summaryDay ? full.replace(/^\d{1,2} \w{3} \d{4}, /, '') : full;
  return `data built ${when}`;
}
