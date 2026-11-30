#!/usr/bin/env bash
# One-line install for macOS / Linux / Git Bash:
#   curl -fsSL <repo-raw-url>/install.sh | bash
#   curl -fsSL <repo-raw-url>/install.sh | bash -s -- --force
set -euo pipefail

REPO_URL="${LILLY_STATUSLINE_REPO:-https://github.com/madupalli-aneesh/lilly_code_statusline.git}"

command -v node >/dev/null || { echo "✖ Node.js 18+ is required"; exit 1; }
command -v git  >/dev/null || { echo "✖ git is required"; exit 1; }

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
git clone --quiet --depth 1 "$REPO_URL" "$tmp/repo"
node "$tmp/repo/scripts/install.js" "$@"
