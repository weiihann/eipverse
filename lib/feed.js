// One small helper for research/engineering post sources (posts/*.js). A source is
// { chain, label, url, fetch({ since }) -> [{ title, url, date: 'YYYY-MM-DD', author? }] }.
// Posts only: top-level articles and topics, never replies. Items without a title, link or parseable date are
// dropped by the build (collectPosts) and counted, never filled in.
import { fetchText } from './util.js';

export const decode = (s = '') => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' })[e])
  .trim();

const tag = (xml, name) => decode(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`).exec(xml)?.[1] || '');

/** Date or timestamp string -> UTC 'YYYY-MM-DD', or null when it does not parse. */
export function isoDay(s) {
  const t = Date.parse(s);
  return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : null;
}

/** RSS 2.0 items -> { title, url, date, author, categories, description }. Regex-based so unescaped `&` in a feed does not break it. */
export function parseRss(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, it]) => ({
    title: tag(it, 'title'), url: tag(it, 'link'), date: isoDay(tag(it, 'pubDate')), author: tag(it, 'dc:creator') || null,
    categories: [...it.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/g)].map((m) => decode(m[1])), description: tag(it, 'description'),
  }));
}

/** A source for a plain RSS feed. `keep(item)` optionally filters the parsed items. */
export const rssSource = ({ chain, label, url, keep = () => true }) => ({
  chain, label, url,
  async fetch() { return parseRss(await fetchText(url)).filter(keep); },
});

/** Run every source and keep posts dated on or after `since`. A failed or empty feed is reported, not hidden. */
export async function collectPosts(sources, since, now = new Date()) {
  const results = await Promise.all(sources.map(async (s) => {
    const meta = { id: s.id, chain: s.chain, label: s.label, url: s.url, fetched_at: now.toISOString() };
    try {
      const items = await s.fetch({ since });
      const dated = items.filter((p) => p.title && p.url && /^\d{4}-\d{2}-\d{2}$/.test(p.date || ''));
      const posts = dated.filter((p) => p.date >= since).map((p) => ({ chain: s.chain, source: s.id, title: p.title, url: p.url, date: p.date, author: p.author || null }));
      const dropped = items.length - dated.length;
      const latest = dated.reduce((m, p) => (p.date > m ? p.date : m), '') || null;
      if (!items.length) return { meta: { ...meta, status: 'empty', reason: 'The feed returned no posts.', count: 0, latest, dropped }, posts };
      return { meta: { ...meta, status: 'ok', reason: null, count: posts.length, latest, dropped }, posts };
    } catch (e) {
      return { meta: { ...meta, status: 'error', reason: `Fetch failed: ${e.message}`, count: 0, latest: null, dropped: 0 }, posts: [] };
    }
  }));
  const posts = results.flatMap((r) => r.posts).sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1));
  return { since, sources: results.map((r) => r.meta), posts };
}
