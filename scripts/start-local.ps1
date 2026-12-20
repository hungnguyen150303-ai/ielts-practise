$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)

# Codex's bundled Node is not necessarily on an ordinary terminal's PATH.
$nodeCandidates = @()
$installedNode = Get-Command node.exe -ErrorAction SilentlyContinue
if ($installedNode) { $nodeCandidates += $installedNode.Source }
$nodeCandidates += (Join-Path $env:ProgramFiles 'nodejs\node.exe')
$nodeCandidates += (Join-Path $env:LOCALAPPDATA 'Programs\nodejs\node.exe')
try {
    $runtimePackages = Get-AppxPackage '*CodexPrimaryRuntime*' -ErrorAction Stop |
        Sort-Object Version -Descending
    foreach ($runtimePackage in $runtimePackages) {
        $nodeCandidates += (Join-Path $runtimePackage.InstallLocation 'dependencies\node\bin\node.exe')
    }
} catch {
    # Standard Node installations remain usable when Appx discovery is unavailable.
}

$nodeExecutable = $null
foreach ($candidate in ($nodeCandidates | Select-Object -Unique)) {
    if (-not (Test-Path -LiteralPath $candidate -PathType Leaf)) { continue }
    try {
        $runtimeVersion = [version]((& $candidate -p 'process.versions.node') | Select-Object -Last 1)
        if ($LASTEXITCODE -eq 0 -and $runtimeVersion -ge [version]'22.13.0') {
            $nodeExecutable = $candidate
            break
        }
    } catch { continue }
}
if (-not $nodeExecutable) {
    Write-Host 'Node.js 22.13 or newer was not found. Install Node.js LTS from https://nodejs.org/ and reopen this launcher.'
    exit 1
}
if (-not (Test-Path -LiteralPath 'node_modules\vinext\dist\cli.js')) {
    Write-Host 'Project dependencies are missing. Install Node.js LTS, then run npm install in this folder.'
    exit 1
}

$env:PATH = (Split-Path -Parent $nodeExecutable) + ';' + $env:PATH
try {
    $runningPage = Invoke-WebRequest -Uri 'http://127.0.0.1:5173/' -UseBasicParsing -TimeoutSec 5
    if ($runningPage.StatusCode -eq 200 -and $runningPage.Content -match 'IELTS') {
        Write-Host 'IELTS Studio is already running: http://127.0.0.1:5173/'
        exit 0
    }
} catch {
    # No running IELTS instance; start it below.
}
Write-Host 'IELTS Studio: http://127.0.0.1:5173/'
Write-Host 'Keep this window open while practising. Press Ctrl+C to stop.'
& $nodeExecutable 'scripts/run-framework.mjs' 'dev'
exit $LASTEXITCODE
