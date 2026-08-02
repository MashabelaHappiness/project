@echo off
REM ============================================================
REM  TruthLens - Build React frontend for production
REM  Creates frontend/dist which Flask serves at http://127.0.0.1:5000
REM ============================================================
cd /d "%~dp0frontend"

set PATH=C:\Program Files\nodejs;%PATH%
node --version
if errorlevel 1 (
    echo ERROR: Node.js was not found. Install it from https://nodejs.org first.
    pause
    exit /b 1
)

if not exist node_modules (
    echo Installing dependencies first...
    call npm install --no-audit --no-fund
)

echo Building the React app...
call npm run build

if errorlevel 1 (
    echo.
    echo Build failed.
    pause
    exit /b 1
)

echo.
echo ============================================
echo  Build complete! Restart the backend:
echo  run_backend.bat  - then open http://127.0.0.1:5000
echo ============================================
pause

