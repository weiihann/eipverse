import { rssSource } from '../lib/feed.js';

// Already the Research & Development category. /category/.../feed.xml 404s; this per-category path works.
export default rssSource({ chain: 'Ethereum', label: 'EF blog: Research & Development', url: 'https://blog.ethereum.org/en/research-and-development/feed.xml' });
