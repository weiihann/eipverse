import { rssSource } from '../lib/feed.js';

// Already the Protocol Announcements category.
export default rssSource({ chain: 'Ethereum', label: 'EF blog: Protocol Announcements', url: 'https://blog.ethereum.org/en/protocol/feed.xml' });
