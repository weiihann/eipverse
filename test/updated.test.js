import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lastUpdatedLabel } from '../site/derive.js';
import { execFileSync } from 'node:child_process';

const built = Date.parse('2026-12-08T05:37:22.403Z');
const LOCAL = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(built);
const twoHoursLater = built + 2 * 36e5 + 9 * 60e3;
for (const [tz, local] of [['Asia/Kuala_Lumpur', '8 Dec 2026, 13:37'], ['America/New_York', '8 Dec 2026, 00:37'], ['UTC', '8 Dec 2026, 05:37']]) {
  test(`last updated banner shows the build time in the visitor's timezone (${tz})`, () => {
    const out = execFileSync(process.execPath, ['--input-type=module', '-e',
      `import { lastUpdatedLabel } from ${JSON.stringify(new URL('../site/derive.js', import.meta.url).href)}; console.log(lastUpdatedLabel(${built}, ${twoHoursLater}));`],
    { env: { ...process.env, TZ: tz }, encoding: 'utf8' }).trim();
    assert.equal(out, `last updated ${local} (2h ago)`);
  });
}

test('relative age steps: just now, minutes, hours, days', () => {
  assert.equal(lastUpdatedLabel(built, built + 30e3), `last updated ${LOCAL} (just now)`);
  assert.equal(lastUpdatedLabel(built, built - 5e3), `last updated ${LOCAL} (just now)`);
  assert.equal(lastUpdatedLabel(built, built + 5 * 60e3), `last updated ${LOCAL} (5m ago)`);
  assert.equal(lastUpdatedLabel(built, built + 23 * 36e5 + 59 * 60e3), `last updated ${LOCAL} (23h ago)`);
  assert.equal(lastUpdatedLabel(built, built + 3 * 864e5), `last updated ${LOCAL} (3d ago)`);
});

test('no banner text when the build time is missing', () => {
  assert.equal(lastUpdatedLabel(NaN), '');
  assert.equal(lastUpdatedLabel(Date.parse(undefined)), '');
});
