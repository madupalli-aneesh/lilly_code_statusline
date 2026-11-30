---
description: Install, check or remove the Lilly Code budget status line
argument-hint: "[check | force | uninstall]"
allowed-tools: Bash(node:*)
---

Manage the lilly_code_statusline status line. The argument is: "$ARGUMENTS".

Run exactly one command, based on the argument:

- empty → `node "${CLAUDE_PLUGIN_ROOT}/scripts/install.js"`
- `check` → `node "${CLAUDE_PLUGIN_ROOT}/scripts/install.js" --check`
- `force` → `node "${CLAUDE_PLUGIN_ROOT}/scripts/install.js" --force`
- `uninstall` → `node "${CLAUDE_PLUGIN_ROOT}/scripts/install.js" --uninstall`

Then report the result in two or three short lines.

- If it says a status line already exists, show the user that command and ask whether to
  replace it; if they agree, run the `--force` form. Their old one is saved and restored
  on uninstall.
- If the preview says `login needed`, tell them to run `! lilly-code login`.
- After a successful install or uninstall, remind them to restart Claude Code.
