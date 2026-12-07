import { fetchText } from '../lib/util.js';
import { decode, isoDay } from '../lib/feed.js';

// Category Labs (the Monad core-dev company) has no RSS; the listing page is public HTML with a visible date per post.
const URL_ = 'https://www.category.xyz/blogs';

/** Listing HTML -> posts. Date text such as "November 19, 2026" is read as a UTC day. */
export function parseListing(html) {
  return [...html.matchAll(/<a href="(\/blogs\/[^"]+)"[^>]*class="blog-list_link[^"]*"[^>]*>\s*<div class="blog-list_title[^"]*">([\s\S]*?)<\/div>\s*<div>([^<]*)<\/div>/g)]
    .map(([, path, title, date]) => ({ title: decode(title), url: new URL(path, URL_).href, date: isoDay(`${decode(date)} UTC`) }));
}

export default {
  chain: 'Monad', label: 'Category Labs blog', url: URL_,
  async fetch() { return parseListing(await fetchText(URL_)); },
};
