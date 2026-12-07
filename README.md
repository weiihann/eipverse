# <img src="site/favicon.svg" width="36" height="36" alt="eipverse"> eipverse

Track how each chain evolves side by side.

[eipverse.com](https://eipverse.com) is a static page of improvement proposals and network upgrades, read from each chain's own sources.

Machine-readable data is at [eipverse.com/data.json](https://eipverse.com/data.json). [llms.txt](https://eipverse.com/llms.txt) lists the views, schema, and per-chain endpoints.

The Updates tab and [feed.xml](https://eipverse.com/feed.xml) list what changed between daily builds ([changes.json](https://eipverse.com/changes.json)). Each build diffs against the live `data.json` and appends to the live `changes.json`, so nothing is stored outside the site.

The Research section of the Updates tab (`?view=updates&show=research`) lists research and engineering blog posts from the last 90 days, newest first: posts only, never forum replies. Data is `research` in `data.json` and [api/research.json](https://eipverse.com/api/research.json). Posts are not proposals and are not in `feed.xml`.

## Chains

Thirteen chains, in the same order as the site (`site/chains.js`).

| Chain | Sources |
| --- | --- |
| Ethereum | [EIPs](https://github.com/ethereum/EIPs/tree/master/EIPS), [ERCs](https://github.com/ethereum/ERCs/tree/master/ERCS) |
| BNB Chain | [BEPs](https://github.com/bnb-chain/BEPs/blob/master/README.md), [BSC](https://github.com/bnb-chain/bsc/blob/master/params/config.go), [opBNB](https://github.com/bnb-chain/opbnb/blob/develop/op-node/chaincfg/chains.go) |
| Hyperliquid | [HIPs](https://hyperliquid.gitbook.io/hyperliquid-docs/hyperliquid-improvement-proposals-hips) |
| Avalanche C-Chain | [ACPs](https://github.com/avalanche-foundation/ACPs/tree/main/ACPs), [avalanchego](https://github.com/ava-labs/avalanchego/blob/master/upgrade/upgrade.go) |
| Arbitrum | [Upgrades](https://github.com/ArbitrumFoundation/docs/blob/main/content/docs/network-upgrades.mdx), [Forum](https://forum.arbitrum.foundation/c/proposals/7), [Snapshot](https://snapshot.box/#/s:arbitrumfoundation.eth), [Governors](https://docs.arbitrum.foundation/deployment-addresses) |
| Polygon PoS | [PIPs](https://github.com/0xPolygon/Polygon-Improvement-Proposals/tree/main/PIPs), [PRCs](https://github.com/0xPolygon/Polygon-Improvement-Proposals/tree/main/PIPs/PRC), [bor releases](https://github.com/0xPolygon/bor/releases) (newest release's mainnet config; [develop](https://github.com/0xPolygon/bor/blob/develop/internal/cli/server/chains/mainnet.go) for forks not yet released) |
| Sei | [SIPs](https://github.com/sei-protocol/sips/tree/main/sips), [governance](https://rest.sei-apis.com/cosmos/gov/v1beta1/proposals?pagination.limit=500) |
| Gnosis Chain | [Network upgrades](https://github.com/gnosischain/specs/tree/master/network-upgrades), [GIPs](https://snapshot.box/#/s:gnosis.eth) |
| Optimism / OP Stack | [Specs](https://github.com/ethereum-optimism/specs/blob/main/specs/SUMMARY.md), [OP Mainnet](https://github.com/ethereum-optimism/superchain-registry/blob/main/superchain/configs/mainnet/op.toml), [Upgrade proposals](https://gov.optimism.io/search?q=%22Upgrade%20Proposal%22%20in%3Atitle) |
| Monad | [MIPs](https://github.com/monad-crypto/MIPs/tree/main/MIPs), [MRCs](https://github.com/monad-crypto/MIPs/tree/main/MRCs), [monad-bft](https://github.com/category-labs/monad-bft/blob/master/monad-chain-config/src/lib.rs) |
| Base | [Chain config](https://github.com/base/base/blob/main/crates/common/chains/src/config.rs) |
| Tempo | [TIPs](https://github.com/tempoxyz/tempo/tree/main/tips), [genesis](https://github.com/tempoxyz/tempo/blob/main/crates/chainspec/src/genesis/presto.json) |
| Solana (non-EVM) | [SIMDs](https://github.com/solana-foundation/solana-improvement-documents/tree/main/proposals), [Feature Gate Tracker Schedule](https://github.com/anza-xyz/agave/wiki/Feature-Gate-Tracker-Schedule) |

## Run locally

No dependencies. Node 18 or later. Set `GITHUB_TOKEN` to raise the GitHub API rate limit.

```sh
npm run build   # fetch live sources into site/data.json
npm test
npm run serve   # http://127.0.0.1:8787
```

## Add a chain

Add a file in `adapters/` and a row in `site/chains.js`. `build.js` runs every adapter in that folder.

The default export is `{ chain, sources, fetch }`. `sources` is `[{ label, url }]`. `fetch()` returns `{ proposals, notes?, reason? }`.

## Add a research source

Add one file in `posts/`. The default export is `{ chain, label, url, fetch }`, where `fetch({ since })` returns `[{ title, url, date: 'YYYY-MM-DD', author? }]`. For an RSS feed, `rssSource({ chain, label, url, keep? })` in `lib/feed.js` is the whole file. Posts without a title, link or date are skipped and counted, never filled in. A feed that fails is shown on the page.

Sources today: ethresear.ch (topics, not replies), the EF blog's Research & Development and Protocol Announcements feeds, Category Labs (Monad), Sei Labs Research, Tempo Engineering, and Base Engineering.

## Deploy

`.github/workflows/deploy.yml` builds `site/` daily and on every push to `main`, then deploys the static assets to Cloudflare Workers. The deploy step uses the `CLOUDFLARE_API_TOKEN` repository secret.
