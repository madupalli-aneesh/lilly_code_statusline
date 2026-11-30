// Run with: node --test
'use strict';

process.env.NO_COLOR = '1';

const test = require('node:test');
const assert = require('node:assert');
const { bar, format, render } = require('../scripts/statusline.js');

const now = Date.UTC(2026, 10, 30, 12, 0, 0);
const data = (cost, pct) => ({
  cost, limit: 500, pct, period: '7d', resetAt: '2026-12-07T00:00:00+00:00', fetchedAt: now,
});

test('bar fills one block per started 10%, the last only at 100%', () => {
  assert.strictEqual(bar(0), '▱▱▱▱▱▱▱▱▱▱');
  assert.strictEqual(bar(3), '▰▱▱▱▱▱▱▱▱▱');
  assert.strictEqual(bar(78.4), '▰▰▰▰▰▰▰▰▱▱');
  assert.strictEqual(bar(95.2), '▰▰▰▰▰▰▰▰▰▱');
  assert.strictEqual(bar(100), '▰▰▰▰▰▰▰▰▰▰');
  assert.strictEqual(bar(140), '▰▰▰▰▰▰▰▰▰▰');
});

test('matches the agreed design and keeps separators aligned', () => {
  const a = format(data(14.83, 3.0), now);
  const b = format(data(392.1, 78.4), now);
  const c = format(data(476, 95.2), now);
  assert.strictEqual(a, 'B (7d) ▰▱▱▱▱▱▱▱▱▱ 3.0%  | $14.83 / $500.00  | R - 12/7/2026');
  assert.strictEqual(b, 'B (7d) ▰▰▰▰▰▰▰▰▱▱ 78.4% | $392.10 / $500.00 | R - 12/7/2026');
  assert.strictEqual(c, 'B (7d) ▰▰▰▰▰▰▰▰▰▱ 95.2% | $476.00 / $500.00 | R - 12/7/2026');
  assert.strictEqual(a.indexOf('|'), b.indexOf('|'));
  assert.strictEqual(a.lastIndexOf('|'), b.lastIndexOf('|'));
});

test('stale data is marked with *', () => {
  const old = { ...data(14.83, 3.0), fetchedAt: now - 10 * 60 * 1000 };
  assert.ok(format(old, now).endsWith(' *'));
});

test('states without data', () => {
  assert.strictEqual(render(null, now), 'B (7d) loading…');
  assert.strictEqual(render({ error: 'auth' }, now), 'B (7d) login needed');
  assert.strictEqual(render({ error: 'network' }, now), 'B (7d) unavailable');
  assert.ok(render({ error: 'network', data: data(14.83, 3.0) }, now).startsWith('B (7d) ▰'));
});
