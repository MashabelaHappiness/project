@echo off
REM ============================================================
REM  TruthLens - Backend API Server (Flask)
REM  Start the Flask API on http://127.0.0.1:5000
REM ============================================================
cd /d "%~dp0"

REM Activate the virtual environment
call .venv\Scripts\activate.bat

REM Start the Flask API server
echo Starting TruthLens API on http://127.0.0.1:5000 ...
python backend\app.py
pause

