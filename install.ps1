# One-line install for Windows PowerShell:
#   irm <repo-raw-url>/install.ps1 | iex
# To replace an existing status line, set $env:LILLY_STATUSLINE_FORCE = "1" first.
$ErrorActionPreference = 'Stop'

$repo = if ($env:LILLY_STATUSLINE_REPO) { $env:LILLY_STATUSLINE_REPO } else { 'https://github.com/madupalli-aneesh/lilly_code_statusline.git' }

if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js 18+ is required' }
if (-not (Get-Command git  -ErrorAction SilentlyContinue)) { throw 'git is required' }

$tmp = Join-Path ([IO.Path]::GetTempPath()) ("lilly-statusline-" + [guid]::NewGuid())
try {
    git clone --quiet --depth 1 $repo "$tmp\repo"
    $installArgs = @()
    if ($env:LILLY_STATUSLINE_FORCE -eq '1') { $installArgs += '--force' }
    node "$tmp\repo\scripts\install.js" @installArgs
} finally {
    Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
}
