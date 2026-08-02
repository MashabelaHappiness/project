@echo off
REM ============================================================
REM  TruthLens - One-time Setup Script
REM  Installs Python deps, creates venv, seeds the database
REM ============================================================
cd /d "%~dp0"

echo ============================================
echo  TruthLens Setup
echo ============================================

REM 1. Create virtual environment if it doesn't exist
if not exist .venv (
    echo Creating virtual environment...
    python -m venv .venv
)

REM 2. Activate and install Python dependencies
call .venv\Scripts\activate.bat
echo Installing Python dependencies...
pip install -r backend\requirements.txt

REM 3. Seed the database
echo Seeding the database...
python backend\seed.py

REM 4. Optional: train the model
echo.
echo NOTE: For real ML predictions run: python backend\train_model.py
echo The system works in heuristic fallback mode until then.

echo.
echo ============================================
echo  Setup complete!
echo  Run run_backend.bat to start the API
echo  Run run_frontend.bat to start React (requires Node.js)
echo ============================================
pause

