import { rssSource } from '../lib/feed.js';

// The engineering channel only. tempo.com/rss.xml is mostly /learn/ tutorials and product posts.
export default rssSource({ chain: 'Tempo', label: 'Tempo Engineering', url: 'https://tempo.com/blog/engineering/rss.xml' });
