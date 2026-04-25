$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$nodeDir = Join-Path $projectRoot "tools\\node"
$nodeExe = Join-Path $nodeDir "node.exe"

if (-not (Test-Path $nodeExe)) {
    throw "Missing portable Node runtime at $nodeExe. Re-download tools or run npm setup again."
}

if (-not (Test-Path (Join-Path $projectRoot "pitch_deck\\generate_pitch_deck.js"))) {
    throw "Missing deck generator at pitch_deck\\generate_pitch_deck.js."
}

$env:Path = "$nodeDir;$env:Path"
Push-Location $projectRoot
try {
    & $nodeExe -e "require('./pitch_deck/generate_pitch_deck.js')"
}
finally {
    Pop-Location
}
