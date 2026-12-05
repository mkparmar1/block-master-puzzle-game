# Publishes hosting/public (including /privacy-policy) to Firebase Hosting for project block-master-puzzle.
$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$hostingDir = Join-Path (Split-Path -Parent $scriptDir) "hosting"

if (-not (Get-Command firebase -ErrorAction SilentlyContinue)) {
    Write-Error "Firebase CLI is not installed. Install with: npm install -g firebase-tools, then run: firebase login"
    exit 1
}

Push-Location $hostingDir
try {
    firebase deploy --only hosting --project block-master-puzzle-app
} finally {
    Pop-Location
}
