#!/usr/bin/env node
// Installs or removes lilly_code_statusline.
//
//   node scripts/install.js              install (keeps an existing status line unless --force)
//   node scripts/install.js --force      install, replacing an existing status line
//   node scripts/install.js --uninstall  restore the previous status line and remove files
//   node scripts/install.js --check      report whether it is installed and working
//
// It copies statusline.js to ~/.claude/lilly_code_statusline/, backs up
// ~/.claude/settings.json, and adds a single "statusLine" block.

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const CLAUDE_DIR = path.join(os.homedir(), '.claude');
const SETTINGS = path.join(CLAUDE_DIR, 'settings.json');
const TARGET_DIR = path.join(CLAUDE_DIR, 'lilly_code_statusline');
const TARGET_SCRIPT = path.join(TARGET_DIR, 'statusline.js');
const PREVIOUS_FILE = path.join(TARGET_DIR, 'previous-statusline.json');
const SOURCE_SCRIPT = path.join(__dirname, 'statusline.js');

const args = new Set(process.argv.slice(2));
const log = msg => console.log(msg);
const fwd = p => p.replace(/\\/g, '/');

function readSettings() {
  if (!fs.existsSync(SETTINGS)) return {};
  const text = fs.readFileSync(SETTINGS, 'utf8');
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${SETTINGS} is not valid JSON; fix it and run again.`);
  }
}

function writeSettings(obj) {
  fs.mkdirSync(CLAUDE_DIR, { recursive: true });
  fs.writeFileSync(SETTINGS, JSON.stringify(obj, null, 2) + '\n');
}

function backupSettings() {
  if (!fs.existsSync(SETTINGS)) return null;
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backup = `${SETTINGS}.bak-${stamp}`;
  fs.copyFileSync(SETTINGS, backup);
  return backup;
}

const isOurs = sl => !!(sl && typeof sl.command === 'string' && sl.command.includes('lilly_code_statusline'));

function ourStatusLine() {
  return {
    type: 'command',
    // Full path to this Node, so it works even when Claude Code's shell has no
    // `node` on PATH (common with nvm or Homebrew on macOS/Linux).
    command: `"${fwd(process.execPath)}" "${fwd(TARGET_SCRIPT)}"`,
    padding: 0,
    refreshInterval: 30,
  };
}

function preview() {
  try {
    return execFileSync(process.execPath, [TARGET_SCRIPT, '--now'], { encoding: 'utf8', timeout: 30000 }).trim();
  } catch {
    return '(could not run the status line)';
  }
}

function install() {
  const major = Number(process.versions.node.split('.')[0]);
  if (major < 18) throw new Error(`Node 18 or later is needed (found ${process.versions.node}).`);

  const settings = readSettings();
  const existing = settings.statusLine;

  if (existing && !isOurs(existing) && !args.has('--force')) {
    log('You already have a status line:');
    log(`  ${existing.command}`);
    log('Run again with --force to replace it (it is saved and restored on --uninstall).');
    process.exitCode = 2;
    return;
  }

  fs.mkdirSync(TARGET_DIR, { recursive: true });
  fs.copyFileSync(SOURCE_SCRIPT, TARGET_SCRIPT);

  if (existing && !isOurs(existing)) {
    fs.writeFileSync(PREVIOUS_FILE, JSON.stringify(existing, null, 2));
  }

  const backup = backupSettings();
  settings.statusLine = ourStatusLine();
  writeSettings(settings);

  log('✔ Installed lilly_code_statusline');
  log(`  script:   ${TARGET_SCRIPT}`);
  if (backup) log(`  backup:   ${backup}`);
  log(`  preview:  ${preview()}`);
  log('Restart Claude Code to see it under the prompt.');
}

function uninstall() {
  const settings = readSettings();
  if (isOurs(settings.statusLine)) {
    backupSettings();
    if (fs.existsSync(PREVIOUS_FILE)) {
      settings.statusLine = JSON.parse(fs.readFileSync(PREVIOUS_FILE, 'utf8'));
      log('✔ Restored your previous status line');
    } else {
      delete settings.statusLine;
    }
    writeSettings(settings);
  }
  fs.rmSync(TARGET_DIR, { recursive: true, force: true });
  log('✔ Removed lilly_code_statusline. Restart Claude Code.');
}

function check() {
  const settings = readSettings();
  const wired = isOurs(settings.statusLine);
  log(`settings.json wired:  ${wired ? 'yes' : 'no'}`);
  log(`script present:       ${fs.existsSync(TARGET_SCRIPT) ? 'yes' : 'no'}`);
  if (fs.existsSync(TARGET_SCRIPT)) log(`live output:          ${preview()}`);
  if (!wired) process.exitCode = 1;
}

try {
  if (args.has('--uninstall')) uninstall();
  else if (args.has('--check')) check();
  else install();
} catch (err) {
  console.error(`✖ ${err.message}`);
  process.exitCode = 1;
}
