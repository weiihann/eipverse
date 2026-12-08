# Daily summary data

`summary.json` feeds the "daily summary" box at the top of the Proposals view. The daily audit rewrites it each day. The build copies it into `site/data.json` as `summary`.

```json
{
  "date": "2026-12-08",
  "items": [
    {
      "chain": "Polygon PoS",
      "lead": "Salvador moved to block 99,034,200",
      "text": "One or two plain sentences.",
      "links": [{ "label": "bor v2.13.0 release notes", "url": "https://github.com/0xPolygon/bor/releases/tag/v2.13.0" }]
    }
  ]
}
```

- `date`: the audit day, `YYYY-MM-DD`. Shown in the box header as "Updated 8 Dec 2026".
- `items`: 2 to 4 bullets. The box groups them by chain; within a chain they keep file order, so put the most important first. Each renders as `• **lead:** text links`.
- `chain`: the chain name exactly as in `site/chains.js` (`Polygon PoS`, `BNB Chain`, ...). It becomes the chain heading (logo + name) above that chain's bullets. Chains appear in `site/chains.js` order, whatever order the items are in. Several items for one chain share one heading.
- `lead`: short bold start of the bullet. The page adds the colon. Do not repeat the chain name here; the heading already shows it.
- `links`: at least one canonical source per item (release notes, client config, official docs). https only. Rendered inline, underlined, after the text.

Rules for the audit:
- Only write what a linked canonical source says. No source, no item. Never invent a date, block or status.
- Times in MYT; add UTC in brackets when the source states UTC.
- Keep the prose short and plain, no hype.
- Nothing new that day: keep the previous items only if they are still upcoming, otherwise leave `items` empty. A missing file or empty `items` renders no box.

`npm test` (test/summary.test.js) checks the committed file and fails on a bad date, an empty field, or a link that is not https. The build fails the same way.
