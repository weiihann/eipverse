import { fetchJson } from '../lib/util.js';
import { decode } from '../lib/feed.js';

// ethresear.ch topics, newest-created first (Discourse /latest.json?order=created). A topic is one top-level post;
// replies are never read. Categories that are not research are dropped.
const BASE = 'https://ethresear.ch';
const SKIP_CATEGORIES = new Set(['Administrivia', 'Mining', 'Better ICOs', 'The Merge']);
const MAX_PAGES = 20;

/** One /latest.json page + the category id->name map -> posts (the build's date window drops old pinned topics). */
export function pagePosts(page, categories) {
  const users = new Map((page.users || []).map((u) => [u.id, u.name || u.username]));
  return page.topic_list.topics
    .filter((t) => !SKIP_CATEGORIES.has(categories.get(t.category_id)))
    .map((t) => {
      const op = t.posters?.find((p) => /Original Poster/.test(p.description))?.user_id;
      return { title: decode(t.title), url: `${BASE}/t/${t.slug}/${t.id}`, date: t.created_at?.slice(0, 10) ?? null, author: users.get(op) || null };
    });
}

export default {
  chain: 'Ethereum', label: 'ethresear.ch', url: `${BASE}/latest?order=created`,
  async fetch({ since }) {
    const cats = await fetchJson(`${BASE}/categories.json`);
    const categories = new Map(cats.category_list.categories.map((c) => [c.id, c.name]));
    const out = [];
    for (let n = 0; n < MAX_PAGES; n++) {
      const page = await fetchJson(`${BASE}/latest.json?order=created&no_definitions=true&page=${n}`);
      out.push(...pagePosts(page, categories));
      const unpinned = page.topic_list.topics.filter((t) => !t.pinned);
      if (!unpinned.length || unpinned.every((t) => t.created_at.slice(0, 10) < since)) break;
    }
    return out;
  },
};
