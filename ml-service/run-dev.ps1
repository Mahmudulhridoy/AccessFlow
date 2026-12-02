# PowerShell startup script for AccessFlow ML Service
Set-Location -Path $PSScriptRoot

if (Test-Path ".venv\Scripts\Activate.ps1") {
    & ".venv\Scripts\Activate.ps1"
}

$env:PYTHONPATH = "src"
$env:ALLOW_DEV_MODEL = "true"

# Read ML_SERVICE_API_KEY from server/.env if available
if (Test-Path "..\server\.env") {
    $envLine = Get-Content "..\server\.env" | Where-Object { $_ -match "^ML_SERVICE_API_KEY=" }
    if ($envLine) {
        $env:ML_SERVICE_API_KEY = $envLine.Split("=")[1].Trim()
    }
}

Write-Host "Starting AccessFlow ML Service on http://localhost:8000 ..." -ForegroundColor Cyan
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
