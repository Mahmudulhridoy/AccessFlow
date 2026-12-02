@echo off
cd /d "%~dp0"
REM Starts the ML service with the trained dev model (artifacts\dev) and the same API key the server uses.
if exist .venv\Scripts\activate.bat (
  call .venv\Scripts\activate.bat
)
set PYTHONPATH=src
for /f "tokens=1,* delims==" %%a in ('findstr /b "ML_SERVICE_API_KEY=" ..\server\.env') do set ML_SERVICE_API_KEY=%%b
set ALLOW_DEV_MODEL=true
echo Starting AccessFlow ML Service on http://localhost:8000 ...
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
