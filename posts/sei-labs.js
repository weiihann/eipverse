import { fetchText } from '../lib/util.js';
import { decode } from '../lib/feed.js';

// Sei Labs Research has no RSS; the listing embeds every post with a machine-readable <time dateTime>.
const URL_ = 'https://www.seilabs.io/research';

/** Listing HTML -> posts. */
export function parseListing(html) {
  return [...html.matchAll(/<a [^>]*href="(\/research\/[^"]+)"[^>]*>\s*<time[^>]*dateTime="(\d{4}-\d{2}-\d{2})"[^>]*>[^<]*<\/time>\s*<span[^>]*>\s*<span[^>]*>([\s\S]*?)<\/span>/g)]
    .map(([, path, date, title]) => ({ title: decode(title.replace(/<[^>]+>/g, '')), url: new URL(path, URL_).href, date }));
}

export default {
  chain: 'Sei', label: 'Sei Labs Research', url: URL_,
  async fetch() { return parseListing(await fetchText(URL_)); },
};
