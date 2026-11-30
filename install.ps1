# One-line install for Windows PowerShell:
#   irm https://raw.githubusercontent.com/madupalli-aneesh/lilly_code_statusline/main/install.ps1 | iex
#
# To do something other than install, set LILLY_STATUSLINE_ACTION first:
#   $env:LILLY_STATUSLINE_ACTION = "check"      # is it installed, and what does it show?
#   $env:LILLY_STATUSLINE_ACTION = "force"      # install, replacing an existing status line
#   $env:LILLY_STATUSLINE_ACTION = "uninstall"  # restore the previous status line, remove files
$ErrorActionPreference = 'Stop'

$repo = if ($env:LILLY_STATUSLINE_REPO) { $env:LILLY_STATUSLINE_REPO } else { 'https://github.com/madupalli-aneesh/lilly_code_statusline.git' }

if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js 18+ is required' }
if (-not (Get-Command git  -ErrorAction SilentlyContinue)) { throw 'git is required' }

$installArgs = @()
switch ($env:LILLY_STATUSLINE_ACTION) {
    'check'     { $installArgs += '--check' }
    'force'     { $installArgs += '--force' }
    'uninstall' { $installArgs += '--uninstall' }
}
# Older instructions used this variable; keep it working.
if ($env:LILLY_STATUSLINE_FORCE -eq '1' -and $installArgs.Count -eq 0) { $installArgs += '--force' }

$tmp = Join-Path ([IO.Path]::GetTempPath()) ("lilly-statusline-" + [guid]::NewGuid())
try {
    git clone --quiet --depth 1 $repo "$tmp\repo"
    node "$tmp\repo\scripts\install.js" @installArgs
} finally {
    Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
    Remove-Item Env:\LILLY_STATUSLINE_ACTION -ErrorAction SilentlyContinue
}
