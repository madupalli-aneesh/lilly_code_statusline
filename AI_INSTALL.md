# Installing lilly_code_statusline — instructions for AI assistants

You are helping a Lilly associate install a status line that shows their
Lilly Code 7-day budget under the Claude Code prompt:

```
Budget (7d) ▰▱▱▱▱▱▱▱▱▱ 3.6% | $18.14 / $500.00 limit | Reset - 12/7/2026
```

Follow these steps in order. Run each command, read its output, and stop at
the first failure to tell the person what went wrong and how to fix it.

## Rules

- Use the installer. **Do not edit `~/.claude/settings.json` by hand.** The installer
  backs it up and changes only the `statusLine` key.
- **Never print, log or save the output of `lilly-code token`.** It is a credential.
  Only check that the command succeeds.
- If the person already has a status line, **ask before replacing it** (step 4).
- Do not install npm packages. This tool has no dependencies.

## Step 1: Detect the platform

Find out whether the person is on Windows (PowerShell) or macOS/Linux (bash/zsh).
On Windows, run the PowerShell commands below; in Git Bash, use the macOS/Linux ones.

## Step 2: Check the requirements

Run each; all must succeed.

| Check | Command | Pass if | If it fails |
|---|---|---|---|
| Node.js 18+ | `node --version` | `v18` or higher | Ask them to install Node.js LTS from nodejs.org |
| git | `git --version` | any version | Ask them to install git |
| lilly-code | `lilly-code --version` | any version | Point them to https://lilly-code.gateway.llm.lilly.com |
| Logged in | `lilly-code token` (hide the output) | exit code 0 | Ask them to run `lilly-code login` themselves |

To check login without showing the token:

- macOS/Linux: `lilly-code token >/dev/null 2>&1 && echo ok || echo "login needed"`
- PowerShell: `lilly-code token *> $null; if ($?) { "ok" } else { "login needed" }`

## Step 3: Install

macOS / Linux:

```bash
curl -fsSL https://raw.githubusercontent.com/madupalli-aneesh/lilly_code_statusline/main/install.sh | bash
```

Windows PowerShell:

```powershell
irm https://raw.githubusercontent.com/madupalli-aneesh/lilly_code_statusline/main/install.ps1 | iex
```

**Success looks like:**

```
✔ Installed lilly_code_statusline
  script:   <home>/.claude/lilly_code_statusline/statusline.js
  backup:   <home>/.claude/settings.json.bak-<timestamp>
  preview:  Budget (7d) ▰▱▱▱▱▱▱▱▱▱ 3.6% | $18.14 / $500.00 limit | Reset - 12/7/2026
Restart Claude Code to see it under the prompt.
```

## Step 4: If it says a status line already exists

The output shows `You already have a status line:` and the existing command, and
exits with code 2. Show the person that command and ask whether to replace it.
Their old one is saved and comes back if they uninstall. Only if they agree:

- macOS/Linux: `curl -fsSL https://raw.githubusercontent.com/madupalli-aneesh/lilly_code_statusline/main/install.sh | bash -s -- --force`
- PowerShell: `$env:LILLY_STATUSLINE_ACTION = "force"; irm https://raw.githubusercontent.com/madupalli-aneesh/lilly_code_statusline/main/install.ps1 | iex`

## Step 5: Verify

```bash
node ~/.claude/lilly_code_statusline/statusline.js --now
```

(PowerShell: `node "$HOME\.claude\lilly_code_statusline\statusline.js" --now`)

| Output | Meaning | Action |
|---|---|---|
| `Budget (7d) ▰… % \| $… / $… limit \| Reset - …` | Working | Done. Tell them to restart Claude Code |
| `Budget (7d) login needed` | Token expired | Ask them to run `lilly-code login`, then verify again |
| `Budget (7d) unavailable` | Gateway not reachable | Check VPN / Lilly network, then verify again |

## Step 6: Tell the person

- Restart Claude Code; the line appears under the prompt.
- It refreshes about once a minute.
- The colour turns yellow at 70% and red above 90%.
- If it ever disappears (for example after `lilly-code configure`), run the install again.

## Uninstall

- macOS/Linux: `curl -fsSL https://raw.githubusercontent.com/madupalli-aneesh/lilly_code_statusline/main/install.sh | bash -s -- --uninstall`
- PowerShell: `$env:LILLY_STATUSLINE_ACTION = "uninstall"; irm https://raw.githubusercontent.com/madupalli-aneesh/lilly_code_statusline/main/install.ps1 | iex`

This restores their previous status line, if they had one, and removes the files.
