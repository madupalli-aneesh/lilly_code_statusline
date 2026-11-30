# lilly_code_statusline

Your **Lilly Code 7-day budget**, always visible under the Claude Code prompt.

![Budget line under the Claude Code prompt](docs/screenshots/hero.png)

The bar and percentage change colour as you use more of your budget:

![Green under 70%, yellow 70–90%, red over 90%](docs/screenshots/states.png)

- **Budget (7d)**: budget for the current 7-day window
- **▰▱ bar + %**: how much of it you've used (each block is 10%)
- **$ / $ limit**: spent so far / your limit
- **Reset**: the date the budget resets

These are the same numbers as the **Budget (7d)** card on
<https://lilly-code.gateway.llm.lilly.com/usage>.

Other messages you might see:

![Loading, login needed, and stale numbers](docs/screenshots/messages.png)

> Screenshots are illustrations of the real output; the numbers in yours come from your account.

## Requirements

- [`lilly-code`](https://lilly-code.gateway.llm.lilly.com) installed, and logged in (`lilly-code login`)
- Node.js 18 or later
- Claude Code
- Windows, macOS or Linux

## Install (about a minute)

### Option A: Claude Code plugin (recommended)

Inside Claude Code:

```
/plugin marketplace add madupalli-aneesh/lilly_code_statusline
/plugin install lilly_code_statusline@lilly_code_statusline
/lilly_code_statusline:setup
```

Restart Claude Code.

### Option B: one command

**Windows (PowerShell)**

```powershell
irm https://raw.githubusercontent.com/madupalli-aneesh/lilly_code_statusline/main/install.ps1 | iex
```

**macOS / Linux / Git Bash**

```bash
curl -fsSL https://raw.githubusercontent.com/madupalli-aneesh/lilly_code_statusline/main/install.sh | bash
```

### Option C: from a clone

```bash
git clone https://github.com/madupalli-aneesh/lilly_code_statusline.git
cd lilly_code_statusline
node scripts/install.js
```

Restart Claude Code after any option.

## Already have a status line?

The installer won't overwrite it. It stops and shows you the existing one. To replace it:

- Plugin: `/lilly_code_statusline:setup force`
- Script: `node scripts/install.js --force`
- PowerShell: `$env:LILLY_STATUSLINE_FORCE = "1"` before the one-liner

Your old status line is saved and restored when you uninstall.

## Check or remove it

```bash
node scripts/install.js --check       # is it wired up, and what does it show right now?
node scripts/install.js --uninstall   # restore your previous status line and remove files
```

With the plugin: `/lilly_code_statusline:setup check` or `/lilly_code_statusline:setup uninstall`.

## What you might see

| Line | Meaning | Fix |
|---|---|---|
| `Budget (7d) loading…` | First few seconds after install | Wait a moment |
| `Budget (7d) login needed` | Your `lilly-code` token has expired | `lilly-code login` |
| `… Reset - 12/7/2026 *` | Numbers are more than 5 min old (network issue) | Shows last known values; clears itself |
| `Budget (7d) unavailable` | No data could be fetched yet | `node scripts/install.js --check` |
| Nothing under the prompt | `lilly-code configure` may have reset your settings | Run the installer again |
| Nothing under the prompt after changing Node versions (nvm, Homebrew) | The status line uses the Node it was installed with | Run the installer again |

## How it works

Claude Code runs a [status line command](https://code.claude.com/docs/en/statusline)
on every repaint. This one is built to be instant:

1. It prints the last result from `~/.claude/lilly_code_statusline/cache.json` straight away.
2. If that result is over 60 seconds old, it starts a **background** refresh that:
   - gets a token from `lilly-code token`
   - calls `GET <ANTHROPIC_BASE_URL>/api/v1/users/me` on the Lilly gateway
   - saves the cost, limit, percentage and reset date to the cache.
3. `refreshInterval: 30` keeps it updating while you're idle.

**Security**

- The token stays in memory and is only sent to the Lilly gateway.
- It is never written to disk or a log.
- The cache holds just the four numbers and a timestamp.
- No npm dependencies; plain Node.js only.

**Files it touches**

| File | Change |
|---|---|
| `~/.claude/settings.json` | Adds one `statusLine` block. A timestamped `.bak-*` copy is made first. |
| `~/.claude/lilly_code_statusline/` | The script and its cache |

## Development

```bash
npm test                          # unit tests for the layout, bar and states
node scripts/statusline.js --now  # fetch now and print the line
NO_COLOR=1 node scripts/statusline.js
```

> `/api/v1/users/me` is the endpoint the `lilly-code status` command uses. It isn't a published API,
> so if the Lilly Code team changes it, this may need an update.
