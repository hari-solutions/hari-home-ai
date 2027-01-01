# Hari Home AI — Local Windows 11 AI Inference Node Launcher
# Connects OUTBOUND ONLY to https://www.a1bandb.com (zero public ports).

$ErrorActionPreference = "Stop"
$envFile = Join-Path $PSScriptRoot ".env"

if (-not (Test-Path $envFile)) {
    Write-Error "Missing $envFile. Copy .env.example to .env and fill AI_NODE_ID and AI_NODE_TOKEN from https://www.a1bandb.com/ai-connection."
    exit 1
}

Get-Content $envFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
        $parts = $line.Split("=", 2)
        [System.Environment]::SetEnvironmentVariable($parts[0].Trim(), $parts[1].Trim(), "Process")
    }
}

$env:PYTHONPATH = Join-Path $PSScriptRoot "src"
Write-Host "Starting Hari Home AI local inference node (outbound-only)..."
python -m hari_ai_node.worker

