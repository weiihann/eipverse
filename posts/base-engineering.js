import { rssSource } from '../lib/feed.js';

// Base's official blog (blog.base.dev redirects here). Kept: the feed's own Engineering category, then a title/description
// check so only posts about the chain itself stay: upgrades, scaling/gas/throughput, fees and blobs, proofs, flashblocks,
// decentralization, outages/postmortems, clients, testnets, bridges, and EIPs/ERCs. App/SDK/product, audit and tooling posts are dropped.
const CHAIN_TOPIC = /\b(upgrades?|hard ?forks?|introducing base [A-Z][a-z]+$|scal(e|ing)|gas|mgas|throughput|capacity|fees?|blobs?|eip-\d+|erc-\d+|rrc-\d+|proofs?|multiproofs?|fault|cannon|mtcannon|flashblocks|faster|decentrali[sz]ation|stage 1|postmortem|outage|incident|reth|stack|sequenc\w*|testnet|sepolia|goerli|mainnet|bridg\w*|keystore|account abstraction|appchains|benchmark\w*|nitro|security-first|governance proposals|superchain|op stack|pectra|glamsterdam|b20)\b/i;
const NOT_CHAIN = /\b(base app|base pay|account sdk|onchaintestkit|security reviews|solady audit|farcaster frames|op-viem|basenames|anti-sybil|base verify|commerce payments|sub accounts|frontend|passkey)\b/i;

export const isChainPost = (p) => p.categories.includes('Engineering') && /\/blog\//.test(p.url)
  && CHAIN_TOPIC.test(`${p.title} ${p.description}`) && !NOT_CHAIN.test(`${p.title} ${p.description}`);

export default rssSource({ chain: 'Base', label: 'Base blog: Engineering', url: 'https://www.base.org/blog/rss.xml', keep: isChainPost });
