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

test('matches the agreed design with single, even spacing', () => {
  const a = format(data(14.83, 3.0), now);
  const b = format(data(392.1, 78.4), now);
  const c = format(data(476, 95.2), now);
  assert.strictEqual(a, 'Budget (7d) ▰▱▱▱▱▱▱▱▱▱ 3.0% | $14.83 / $500.00 limit | Reset - 12/7/2026');
  assert.strictEqual(b, 'Budget (7d) ▰▰▰▰▰▰▰▰▱▱ 78.4% | $392.10 / $500.00 limit | Reset - 12/7/2026');
  assert.strictEqual(c, 'Budget (7d) ▰▰▰▰▰▰▰▰▰▱ 95.2% | $476.00 / $500.00 limit | Reset - 12/7/2026');
  for (const line of [a, b, c]) assert.ok(!/  /.test(line), `double space in: ${line}`);
});

test('stale data is marked with *', () => {
  const old = { ...data(14.83, 3.0), fetchedAt: now - 10 * 60 * 1000 };
  assert.ok(format(old, now).endsWith(' *'));
});

test('states without data', () => {
  assert.strictEqual(render(null, now), 'Budget (7d) loading…');
  assert.strictEqual(render({ error: 'auth' }, now), 'Budget (7d) login needed');
  assert.strictEqual(render({ error: 'network' }, now), 'Budget (7d) unavailable');
  assert.ok(render({ error: 'network', data: data(14.83, 3.0) }, now).startsWith('Budget (7d) ▰'));
});
