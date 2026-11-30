#!/usr/bin/env node
// lilly-code-statusline: shows your Lilly Code 7-day budget under the Claude Code prompt.
//
//   B (7d) ▰▱▱▱▱▱▱▱▱▱ 3.0%  | $14.83 / $500.00  | R - 12/7/2026
//
// Claude Code runs this on every repaint, so it must be fast: it prints from a
// cache file and, when the cache is old, refreshes it in a detached background
// process. The access token comes from `lilly-code token`, stays in memory, and
// is only ever sent to the Lilly gateway.

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

const HOME = os.homedir();
const DATA_DIR = path.join(HOME, '.claude', 'lilly-code-statusline');
const CACHE_FILE = path.join(DATA_DIR, 'cache.json');
const LOCK_FILE = path.join(DATA_DIR, 'refresh.lock');

const REFRESH_AFTER_MS = 60 * 1000; // refresh the cache once it is a minute old
const STALE_AFTER_MS = 5 * 60 * 1000; // mark numbers with * past 5 minutes
const LOCK_TTL_MS = 30 * 1000; // a refresh holding the lock longer is presumed dead
const HTTP_TIMEOUT_MS = 10 * 1000;
const DEFAULT_BASE_URL = 'https://lilly-code-server.api.gateway.llm.lilly.com';

const COLOR = !process.env.NO_COLOR;
const paint = (code, s) => (COLOR ? `\x1b[${code}m${s}\x1b[0m` : s);
const green = s => paint(32, s);
const yellow = s => paint(33, s);
const red = s => paint(31, s);

// ---------------------------------------------------------------- formatting

/** 10 blocks of 10%: any started block shows filled, the last only at 100%. */
function bar(pct) {
  let filled = Math.ceil(pct / 10);
  if (pct > 0) filled = Math.max(filled, 1);
  if (pct < 100) filled = Math.min(filled, 9);
  filled = Math.max(0, Math.min(10, filled));
  return '▰'.repeat(filled) + '▱'.repeat(10 - filled);
}

const money = n => `$${n.toFixed(2)}`;

/** Server reset dates are midnight UTC, so read the calendar day in UTC. */
function resetDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '?';
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}/${d.getUTCFullYear()}`;
}

function format(c, now = Date.now()) {
  const period = c.period || '7d';
  const pct = Math.max(0, c.pct);
  const tone = pct > 90 ? red : pct >= 70 ? yellow : green;

  const pctText = `${pct.toFixed(1)}%`.padEnd(6); // "3.0%  " lines up with "78.4% "
  const limit = money(c.limit);
  const spend = `${money(c.cost)} / ${limit}`.padEnd(`${limit} / ${limit}`.length);
  const stale = now - c.fetchedAt > STALE_AFTER_MS ? ' *' : '';

  return `B (${period}) ${tone(`${bar(pct)} ${pctText}`)}| ${spend} | R - ${resetDate(c.resetAt)}${stale}`;
}

function render(cache, now = Date.now()) {
  if (!cache) return 'B (7d) loading…';
  if (cache.error === 'auth') return `B (7d) ${yellow('login needed')}`;
  if (cache.data) return format(cache.data, now);
  return 'B (7d) unavailable';
}

// ---------------------------------------------------------------- cache

function readCache() {
  try {
    return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
  } catch {
    return null;
  }
}

function writeCache(obj) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${CACHE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(obj));
  fs.renameSync(tmp, CACHE_FILE);
}

function lockIsFresh() {
  try {
    return Date.now() - fs.statSync(LOCK_FILE).mtimeMs < LOCK_TTL_MS;
  } catch {
    return false;
  }
}

function startBackgroundRefresh() {
  if (lockIsFresh()) return;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(LOCK_FILE, String(process.pid));
    const child = spawn(process.execPath, [__filename, '--refresh'], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    child.unref();
  } catch {
    // never let a refresh problem reach the status line
  }
}

// ---------------------------------------------------------------- refresh

function lillyCodeCandidates() {
  const exe = process.platform === 'win32' ? 'lilly-code.exe' : 'lilly-code';
  return ['lilly-code', path.join(HOME, '.local', 'bin', exe)];
}

function getToken() {
  for (const bin of lillyCodeCandidates()) {
    try {
      const out = execFileSync(bin, ['token'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
        timeout: 15 * 1000,
        windowsHide: true,
      }).trim();
      const token = out.split(/\r?\n/).pop().trim();
      if (token) return token;
    } catch {
      // try the next location
    }
  }
  return null;
}

function baseUrl() {
  if (process.env.ANTHROPIC_BASE_URL) return process.env.ANTHROPIC_BASE_URL;
  try {
    const s = JSON.parse(fs.readFileSync(path.join(HOME, '.claude', 'settings.json'), 'utf8'));
    if (s.env && s.env.ANTHROPIC_BASE_URL) return s.env.ANTHROPIC_BASE_URL;
  } catch {
    // fall through
  }
  return DEFAULT_BASE_URL;
}

async function refresh() {
  const previous = readCache();
  const keepData = extra => writeCache({ ...(previous && previous.data ? { data: previous.data } : {}), ...extra });

  try {
    const token = getToken();
    if (!token) return keepData({ error: 'auth', at: Date.now() });

    const res = await fetch(`${baseUrl().replace(/\/+$/, '')}/api/v1/users/me`, {
      headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'lilly-code-statusline' },
      signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
    });
    if (res.status === 401 || res.status === 403) return keepData({ error: 'auth', at: Date.now() });
    if (!res.ok) return keepData({ error: `http ${res.status}`, at: Date.now() });

    const m = (await res.json()).basic_metrics || {};
    const limit = Number(m.budget_limit);
    const cost = Number(m.total_cost_usd);
    if (!Number.isFinite(limit) || !Number.isFinite(cost)) {
      return keepData({ error: 'bad response', at: Date.now() });
    }
    const pct = Number.isFinite(Number(m.budget_utilization_percent))
      ? Number(m.budget_utilization_percent)
      : limit > 0 ? (cost / limit) * 100 : 0;

    writeCache({
      data: { cost, limit, pct, period: m.budget_period || '7d', resetAt: m.budget_reset_at, fetchedAt: Date.now() },
    });
  } catch {
    keepData({ error: 'network', at: Date.now() });
  } finally {
    try { fs.unlinkSync(LOCK_FILE); } catch { /* already gone */ }
  }
}

// ---------------------------------------------------------------- main

async function main() {
  if (process.argv.includes('--refresh')) return refresh();

  if (process.argv.includes('--now')) {
    // Synchronous refresh, for setup checks and troubleshooting.
    await refresh();
    process.stdout.write(render(readCache()) + '\n');
    return;
  }

  const cache = readCache();
  process.stdout.write(render(cache));

  const lastTry = cache ? (cache.at || (cache.data && cache.data.fetchedAt) || 0) : 0;
  const lastData = cache && cache.data ? cache.data.fetchedAt : 0;
  if (Date.now() - Math.max(lastTry, lastData) > REFRESH_AFTER_MS) startBackgroundRefresh();
}

if (require.main === module) {
  main().catch(() => process.stdout.write('B (7d) unavailable'));
}

module.exports = { bar, format, render, resetDate };
