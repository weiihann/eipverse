import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRss, collectPosts } from '../lib/feed.js';
import { isChainPost } from '../posts/base-engineering.js';
import { parseListing as parseCategory } from '../posts/category-labs.js';
import { parseListing as parseSei } from '../posts/sei-labs.js';
import { pagePosts } from '../posts/ethresearch.js';
import { renderLlmsTxt } from '../lib/agent-files.js';

const item = (title, link, cat, desc = '', extra = '') => `<item><title>${title}</title><link>${link}</link><pubDate>Thu, 05 Nov 2026 00:00:00 GMT</pubDate><category>${cat}</category><description>${desc}</description>${extra}</item>`;

test('RSS: CDATA, entities, unescaped & in a category, author from dc:creator, date from pubDate in UTC', () => {
  const xml = `<rss><channel><image><title>Feed</title></image>
    <item><title><![CDATA[PQAI #1: One hash — Keccak]]></title><link>https://x.test/a</link><pubDate>Tue, 24 Nov 2026 23:30:00 GMT</pubDate><category>R&D</category><dc:creator>Ada</dc:creator></item>
    ${item('What&#39;s new', 'https://x.test/b', 'Ecosystem')}
    <item><title>No date</title><link>https://x.test/c</link></item></channel></rss>`;
  const [a, b, c] = parseRss(xml);
  assert.deepEqual([a.title, a.url, a.date, a.author, a.categories], ['PQAI #1: One hash — Keccak', 'https://x.test/a', '2026-11-24', 'Ada', ['R&D']]);
  assert.equal(b.title, "What's new"); assert.equal(b.author, null);
  assert.equal(c.date, null);
});

test('Base: Engineering posts about the chain only', () => {
  const posts = parseRss(`<rss><channel>${[
    item('Introducing Base Denim', 'https://www.base.org/blog/denim', 'Engineering', 'The latest network upgrade, Denim, is now live on mainnet.'),
    item('Flashblocks Deep Dive: How we made Base 10x faster', 'https://www.base.org/blog/flashblocks-deep-dive', 'Engineering'),
    item('How Base Pay Delivers 1-Step Crypto Payments', 'https://www.base.org/blog/1-step-crypto-payments', 'Engineering', 'Base Pay checkout.'),
    item('Weekly', 'https://www.base.org/blog/weekly', 'Ecosystem', 'Scaling and gas news.'),
  ].join('')}</channel></rss>`);
  assert.deepEqual(posts.filter(isChainPost).map((p) => p.url.split('/').pop()), ['denim', 'flashblocks-deep-dive']);
});

test('Category Labs listing: title, absolute link, UTC date from the visible text', () => {
  const html = `<div role="list"><div role="listitem" class="blog-list_item w-dyn-item"><a href="/blogs/associativity" class="blog-list_link u-vflex w-inline-block"><div class="blog-list_title u-text-style-h5 u-line-clamp-1">Associativity of Multiplication Is Hard for Resolution</div><div>November 19, 2026</div></a></div>
    <div role="listitem"><a href="/blogs/apes" class="blog-list_link x"><div class="blog-list_title y">APES: Application-Preferred Execution Sequencing</div><div>November 17, 2026</div></a></div></div>`;
  assert.deepEqual(parseCategory(html), [
    { title: 'Associativity of Multiplication Is Hard for Resolution', url: 'https://www.category.xyz/blogs/associativity', date: '2026-11-19' },
    { title: 'APES: Application-Preferred Execution Sequencing', url: 'https://www.category.xyz/blogs/apes', date: '2026-11-17' },
  ]);
});

test('Sei Labs listing: machine-readable dateTime, entities decoded, abstract span not mistaken for the title', () => {
  const html = `<a class="group grid" href="/research/lthash"><time class="t" dateTime="2026-11-04">Nov 4, 2026</time><span class="min-w-0"><span class="block">Securing Sei: LtHash &#x27;attack&#x27;</span><span class="mt">An abstract.</span></span></a>`;
  assert.deepEqual(parseSei(html), [{ title: "Securing Sei: LtHash 'attack'", url: 'https://www.seilabs.io/research/lthash', date: '2026-11-04' }]);
});

test('ethresear.ch: original poster as author, non-research categories dropped, only topics (no replies) are read', () => {
  const page = {
    users: [{ id: 1, username: 'vs', name: 'Vansh Sahay' }, { id: 2, username: 'mod', name: '' }],
    topic_list: { topics: [
      { id: 10, slug: 'pq-keys', title: 'PQ keys &amp; more', created_at: '2026-12-06T23:30:04.642Z', category_id: 37, pinned: false, posters: [{ description: 'Original Poster', user_id: 1 }, { description: 'Most Recent Poster', user_id: 2 }] },
      { id: 11, slug: 'about', title: 'About', created_at: '2026-12-01T00:00:00Z', category_id: 3, posters: [{ description: 'Original Poster', user_id: 2 }] },
    ] },
  };
  const out = pagePosts(page, new Map([[37, 'Execution Layer Research'], [3, 'Administrivia']]));
  assert.deepEqual(out, [{ title: 'PQ keys & more', url: 'https://ethresear.ch/t/pq-keys/10', date: '2026-12-06', author: 'Vansh Sahay' }]);
});

test('collectPosts: window, newest first, per-source status; failed and empty feeds are reported, bad items dropped not invented', async () => {
  const src = (id, chain, fetch) => ({ id, chain, label: id, url: `https://${id}.test`, fetch });
  const r = await collectPosts([
    src('a', 'Ethereum', async () => [
      { title: 'old', url: 'https://a.test/1', date: '2026-01-01' },
      { title: 'new', url: 'https://a.test/2', date: '2026-12-01', author: 'Ada' },
      { title: 'no date', url: 'https://a.test/3', date: null },
      { title: '', url: 'https://a.test/4', date: '2026-12-02' },
    ]),
    src('b', 'Monad', async () => [{ title: 'mid', url: 'https://b.test/1', date: '2026-11-15' }]),
    src('c', 'Sei', async () => { throw new Error('503 https://c.test'); }),
    src('d', 'Tempo', async () => []),
  ], '2026-09-08', new Date('2026-12-07T00:00:00Z'));
  assert.deepEqual(r.posts.map((p) => [p.chain, p.title, p.author]), [['Ethereum', 'new', 'Ada'], ['Monad', 'mid', null]]);
  const by = Object.fromEntries(r.sources.map((s) => [s.id, s]));
  assert.deepEqual([by.a.status, by.a.count, by.a.latest, by.a.dropped], ['ok', 1, '2026-12-01', 2]);
  assert.deepEqual([by.c.status, by.c.count], ['error', 0]); assert.match(by.c.reason, /503/);
  assert.deepEqual([by.d.status, by.d.count], ['empty', 0]);
});

test('llms.txt lists the research endpoint and the Research view', () => {
  const txt = renderLlmsTxt({ generated_at: 'now', chains: [], research: { since: '2026-09-08', sources: [{}, {}], posts: [{}, {}, {}] } });
  assert.match(txt, /api\/research\.json/); assert.match(txt, /3 research and engineering posts/); assert.match(txt, /view=updates&show=research/);
});
