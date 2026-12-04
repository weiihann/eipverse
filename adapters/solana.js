// Solana (not EVM): SIMDs (Solana Improvement Documents) in solana-foundation/solana-improvement-documents
// (proposals/<n>-<slug>.md, YAML frontmatter with simd, title, status, created, type), plus one network-upgrade row
// per feature gate in Anza's Feature Gate Tracker Schedule, published as JSON on the anza-xyz/agave wiki. The tracker's
// section ("Pending Mainnet Beta Activation", "Pending Testnet Activation", "Fully Activated") is the gate's status.
// The tracker gives testnet and devnet activation epochs and the minimum Agave / Firedancer versions, but no
// mainnet-beta activation epoch or date, so upgrade rows carry no mainnet activation date.
import { ghList, fetchText, fetchJson, raw, blob, tree, pool, row, sectionText, parseFrontmatter } from '../lib/util.js';

const CHAIN = 'Solana';
const SIMDS = 'solana-foundation/solana-improvement-documents', SIMDS_REF = 'main';
export const TRACKER_JSON = 'https://raw.githubusercontent.com/wiki/anza-xyz/agave/feature-gate-tracker-schedule.json';
export const TRACKER_PAGE = 'https://github.com/anza-xyz/agave/wiki/Feature-Gate-Tracker-Schedule';
const simdId = (n) => `SIMD-${String(n).padStart(4, '0')}`;

/** One SIMD file. The id comes from the frontmatter `simd:` field (proposals/0505-*.md says simd: "0506"). */
export function parseSimd(text, path) {
  const fm = parseFrontmatter(text);
  const n = fm?.simd || /^(\d+)-/.exec(path.split('/').pop())?.[1];
  if (!/^\d+$/.test(n || '')) return null;
  const created = /^(\d{4}-\d{2}-\d{2})/.exec(fm?.created || '')?.[1] || null;
  return row({
    chain: CHAIN, id: simdId(n), title: fm?.title, status: fm?.status || null,
    abstract: sectionText(text, ['summary', 'abstract']),
    dates: [{ label: 'created', value: created }], url: blob(SIMDS, SIMDS_REF, path),
    type: fm?.type ? `SIMD · ${fm.type}` : 'SIMD',
  });
}

const clean = (s) => String(s || '').replace(/`/g, '').replace(/\s+/g, ' ').trim();
const versions = (list) => [...new Set((list || []).map(clean).filter(Boolean))];
const epoch = (v) => (v === null || v === undefined || v === '' ? null : String(v));

/** Tracker JSON -> [{section, entry}] in tracker order. Sections are the tracker's own headings. */
export function trackerGates(json) {
  return Object.entries(json || {}).flatMap(([section, list]) => (Array.isArray(list) ? list : []).map((entry) => ({ section, entry })));
}

/** One feature gate as a network-upgrade row, titled as the tracker titles it. */
export function gateRow({ section, entry }) {
  const clients = [['Agave', versions(entry['Min Agave Versions'])], ['Firedancer', versions(entry['Min FD Versions'])]]
    .filter(([, v]) => v.length).map(([c, v]) => `${c} ${v.join(' / ')}`).join(', ');
  const title = clean(entry.Title).replace(/\s*Feature Gate:\s*$/i, '').trim() || entry['Feature ID'];
  return row({
    chain: CHAIN, id: `Gate:${entry['Feature ID']}`, title,
    status: section, target_upgrade: title, type: 'network upgrade (feature gate)',
    abstract: [clean(entry.Description), clients ? `Minimum client versions: ${clients}.` : ''].filter(Boolean).join(' ') || null,
    dates: [
      { label: 'testnet epoch', value: epoch(entry['Testnet Epoch']) },
      { label: 'devnet epoch', value: epoch(entry['Devnet Epoch']) },
    ],
    url: TRACKER_PAGE,
  });
}

export default {
  chain: CHAIN,
  sources: [
    { label: 'solana-foundation/solana-improvement-documents proposals/*.md frontmatter', url: tree(SIMDS, SIMDS_REF, 'proposals') },
    { label: 'Anza Feature Gate Tracker Schedule (anza-xyz/agave wiki, JSON)', url: TRACKER_JSON },
  ],
  async fetch() {
    const files = (await ghList(SIMDS, 'proposals', SIMDS_REF)).filter((f) => /^\d+-.*\.md$/.test(f.name));
    const simds = (await pool(files, 8, async (f) => parseSimd(await fetchText(raw(SIMDS, SIMDS_REF, f.path)), f.path))).filter(Boolean);
    const gates = trackerGates(await fetchJson(TRACKER_JSON)).map(gateRow);
    return {
      proposals: [...simds, ...gates],
      notes: [
        'Solana is not an EVM chain; it is left out of the chain diff.',
        'SIMD status is the document\'s own frontmatter status, which can lag activation.',
        'Feature-gate rows: status is the tracker section. The tracker lists testnet and devnet activation epochs and minimum Agave / Firedancer versions, but no mainnet-beta activation epoch or date.',
      ],
    };
  },
};
