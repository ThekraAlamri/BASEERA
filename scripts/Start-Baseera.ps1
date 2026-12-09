param([ValidateRange(1,65535)][int]$Port = 3000)
$ErrorActionPreference = 'Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    $package = Get-Content -LiteralPath package.json -Raw | ConvertFrom-Json
    if ($package.name -ne 'baseera' -or $package.scripts.dev -ne 'vite') {
        throw 'Run this script from the extracted BASEERA package.'
    }
    if (-not (Test-Path -LiteralPath 'node_modules\.bin\vite.cmd')) {
        & npm.cmd ci
        if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' }
    }
    & npm.cmd run dev -- --host 127.0.0.1 --port $Port
    if ($LASTEXITCODE -ne 0) { throw 'Vite did not start.' }
} finally {
    Pop-Location
}
